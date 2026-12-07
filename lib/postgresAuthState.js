const fs = require('node:fs/promises');
const path = require('node:path');
const { Pool } = require('pg');
const {
    BufferJSON,
    initAuthCreds,
    proto,
    useMultiFileAuthState
} = require('@whiskeysockets/baileys');

const STATE_TABLE = 'silva_baileys_auth_state';
const ARCHIVE_TABLE = 'silva_baileys_auth_archive';
const CONTROL_TABLE = 'silva_baileys_auth_control';
let pool;
let lockClient;
let lockPromise;

function getDatabaseUrl() {
    const explicitUrl = (
        process.env.SILVA_AUTH_DATABASE_URL ||
        process.env.DATABASE_URL ||
        process.env.SILVA_AUTH_DB_URL ||
        ''
    ).trim();
    if (/^postgres(?:ql)?:\/\//i.test(explicitUrl)) return explicitUrl;

    const attachedUrls = Object.entries(process.env)
        .filter(([name, value]) => /^HEROKU_POSTGRESQL_[A-Z0-9]+_URL$/i.test(name) && /^postgres(?:ql)?:\/\//i.test((value || '').trim()))
        .map(([, value]) => value.trim());
    return attachedUrls.length === 1 ? attachedUrls[0] : '';
}

function isPersistentAuthConfigured() {
    return Boolean(getDatabaseUrl());
}

function getNamespace() {
    return (process.env.SILVA_AUTH_NAMESPACE || process.env.HEROKU_APP_NAME || 'silva-md').trim();
}

function getPool() {
    if (!pool) {
        const connectionString = getDatabaseUrl();
        if (!connectionString) throw new Error('PostgreSQL DATABASE_URL is required for persistent WhatsApp auth state.');
        pool = new Pool({
            connectionString,
            ssl: { rejectUnauthorized: false },
            max: 6,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 10000
        });
        pool.on('error', (error) => {
            console.error('Persistent WhatsApp auth database pool error:', error.message);
        });
    }
    return pool;
}

async function ensureLock() {
    if (lockClient) return;
    if (!lockPromise) {
        lockPromise = (async () => {
            const client = await getPool().connect();
            try {
                const { rows } = await client.query(
                    'SELECT pg_try_advisory_lock(hashtext($1)) AS locked',
                    [getNamespace()]
                );
                if (!rows[0]?.locked) {
                    throw new Error(`WhatsApp auth state '${getNamespace()}' is already in use by another process. Run only one bot dyno for this auth namespace.`);
                }
                lockClient = client;
            } catch (error) {
                client.release();
                throw error;
            }
        })().catch((error) => {
            lockPromise = null;
            throw error;
        });
    }
    await lockPromise;
}

async function ensureSchema() {
    await getPool().query(`
        CREATE TABLE IF NOT EXISTS ${STATE_TABLE} (
            namespace TEXT NOT NULL,
            auth_key TEXT NOT NULL,
            value JSONB NOT NULL,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            PRIMARY KEY (namespace, auth_key)
        )
    `);
    await getPool().query(`
        CREATE TABLE IF NOT EXISTS ${ARCHIVE_TABLE} (
            archive_id BIGSERIAL PRIMARY KEY,
            namespace TEXT NOT NULL,
            reason TEXT NOT NULL,
            auth_key TEXT NOT NULL,
            value JSONB NOT NULL,
            archived_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);
    await getPool().query(`
        CREATE TABLE IF NOT EXISTS ${CONTROL_TABLE} (
            namespace TEXT PRIMARY KEY,
            reset_token TEXT NOT NULL,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);
}

function serialize(value) {
    return JSON.stringify(value, BufferJSON.replacer);
}

function deserialize(value) {
    if (value === null || value === undefined) return null;
    const json = typeof value === 'string' ? value : JSON.stringify(value);
    return JSON.parse(json, BufferJSON.reviver);
}

function fixFileName(file) {
    return file.replace(/\//g, '__').replace(/:/g, '-');
}

async function saveRows(rows) {
    const client = await getPool().connect();
    try {
        await client.query('BEGIN');
        for (const { authKey, value } of rows) {
            await client.query(
                `INSERT INTO ${STATE_TABLE} (namespace, auth_key, value, updated_at)
                 VALUES ($1, $2, $3::jsonb, NOW())
                 ON CONFLICT (namespace, auth_key)
                 DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
                [getNamespace(), authKey, serialize(value)]
            );
        }
        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
    } finally {
        client.release();
    }
}

async function seedFromDiskIfNeeded(folder) {
    const existing = await getPool().query(
        `SELECT 1 FROM ${STATE_TABLE} WHERE namespace = $1 AND auth_key = 'creds.json' LIMIT 1`,
        [getNamespace()]
    );
    if (existing.rowCount) return;

    const rows = [];
    try {
        const files = await fs.readdir(folder);
        for (const file of files) {
            if (!file.endsWith('.json')) continue;
            const contents = await fs.readFile(path.join(folder, file), 'utf8');
            rows.push({ authKey: file, value: JSON.parse(contents, BufferJSON.reviver) });
        }
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
    }

    if (!rows.some((row) => row.authKey === 'creds.json')) {
        rows.push({ authKey: 'creds.json', value: initAuthCreds() });
    }
    await saveRows(rows);
}

async function applyOneTimeResetToken() {
    const resetToken = (process.env.SILVA_RESET_AUTH_TOKEN || '').trim();
    if (!resetToken) return;

    const { rows } = await getPool().query(
        `SELECT reset_token FROM ${CONTROL_TABLE} WHERE namespace = $1`,
        [getNamespace()]
    );
    if (rows[0]?.reset_token === resetToken) return;

    await resetPersistentAuthState('manual-reset-token');
    await getPool().query(
        `INSERT INTO ${CONTROL_TABLE} (namespace, reset_token, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (namespace)
         DO UPDATE SET reset_token = EXCLUDED.reset_token, updated_at = NOW()`,
        [getNamespace(), resetToken]
    );
}

async function usePostgresAuthState(folder) {
    if (!isPersistentAuthConfigured()) {
        return useMultiFileAuthState(folder);
    }

    await ensureLock();
    await ensureSchema();
    await applyOneTimeResetToken();
    await seedFromDiskIfNeeded(folder);

    const credsResult = await getPool().query(
        `SELECT value FROM ${STATE_TABLE} WHERE namespace = $1 AND auth_key = 'creds.json'`,
        [getNamespace()]
    );
    if (!credsResult.rowCount) {
        throw new Error('Persistent WhatsApp credentials were not initialized.');
    }
    const creds = deserialize(credsResult.rows[0].value);

    return {
        state: {
            creds,
            keys: {
                get: async (type, ids) => {
                    if (!ids.length) return {};
                    const authKeys = ids.map((id) => fixFileName(`${type}-${id}.json`));
                    const { rows } = await getPool().query(
                        `SELECT auth_key, value FROM ${STATE_TABLE}
                         WHERE namespace = $1 AND auth_key = ANY($2::text[])`,
                        [getNamespace(), authKeys]
                    );
                    const valuesByKey = new Map(rows.map((row) => [row.auth_key, deserialize(row.value)]));
                    const result = {};
                    ids.forEach((id, index) => {
                        let value = valuesByKey.get(authKeys[index]) || null;
                        if (type === 'app-state-sync-key' && value) {
                            value = proto.Message.AppStateSyncKeyData.fromObject(value);
                        }
                        result[id] = value;
                    });
                    return result;
                },
                set: async (data) => {
                    const client = await getPool().connect();
                    try {
                        await client.query('BEGIN');
                        for (const [type, entries] of Object.entries(data)) {
                            for (const [id, value] of Object.entries(entries)) {
                                const authKey = fixFileName(`${type}-${id}.json`);
                                if (value) {
                                    await client.query(
                                        `INSERT INTO ${STATE_TABLE} (namespace, auth_key, value, updated_at)
                                         VALUES ($1, $2, $3::jsonb, NOW())
                                         ON CONFLICT (namespace, auth_key)
                                         DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
                                        [getNamespace(), authKey, serialize(value)]
                                    );
                                } else {
                                    await client.query(
                                        `DELETE FROM ${STATE_TABLE} WHERE namespace = $1 AND auth_key = $2`,
                                        [getNamespace(), authKey]
                                    );
                                }
                            }
                        }
                        await client.query('COMMIT');
                    } catch (error) {
                        await client.query('ROLLBACK').catch(() => {});
                        throw error;
                    } finally {
                        client.release();
                    }
                }
            }
        },
        saveCreds: async () => {
            await saveRows([{ authKey: 'creds.json', value: creds }]);
        }
    };
}

async function resetPersistentAuthState(reason) {
    if (!isPersistentAuthConfigured()) return null;
    await ensureLock();
    await ensureSchema();

    const client = await getPool().connect();
    try {
        await client.query('BEGIN');
        await client.query(
            `INSERT INTO ${ARCHIVE_TABLE} (namespace, reason, auth_key, value)
             SELECT namespace, $2, auth_key, value
             FROM ${STATE_TABLE} WHERE namespace = $1`,
            [getNamespace(), reason]
        );
        await client.query(`DELETE FROM ${STATE_TABLE} WHERE namespace = $1`, [getNamespace()]);
        await client.query(
            `INSERT INTO ${STATE_TABLE} (namespace, auth_key, value, updated_at)
             VALUES ($1, 'creds.json', $2::jsonb, NOW())`,
            [getNamespace(), serialize(initAuthCreds())]
        );
        await client.query('COMMIT');
        return `PostgreSQL auth archive (${getNamespace()}, ${reason})`;
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
    } finally {
        client.release();
    }
}

async function closePersistentAuthStore() {
    if (lockClient) {
        lockClient.release();
        lockClient = null;
        lockPromise = null;
    }
    if (pool) {
        const currentPool = pool;
        pool = null;
        await currentPool.end();
    }
}

module.exports = {
    usePostgresAuthState,
    isPersistentAuthConfigured,
    resetPersistentAuthState,
    closePersistentAuthStore
};
