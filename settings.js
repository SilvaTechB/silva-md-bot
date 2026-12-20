const fs = require('fs-extra');
const path = require('path');
const { getSilvaMdBrand } = require('./lib/branding');

if (fs.existsSync('set.env')) {
    require('dotenv').config({ path: __dirname + '/set.env' });
}

const sessionId = process.env.SESSION_ID || process.env.SESSION || '';
const session = sessionId;
const dev = process.env.OWNER_NUMBER || '254755257907';

const waUsername = process.env.WHATSAPP_USERNAME || 'silvatechnexus';

const devUsernames = (process.env.DEV_USERNAMES
    ? process.env.DEV_USERNAMES.split(',').map(u => u.trim().replace(/^@/, '').toLowerCase())
    : ['silvatechnexus', 'silvanexus', 'silva.tech.nexus', 'silvatech.nexus']
);

const autostatusAutoviewStatus = process.env.AUTOVIEW_STATUS || 'true';
const autostatusAutoLikeStatus = process.env.AUTOLIKE_STATUS || 'true';
const autostatusAutoReplyStatus = process.env.AUTOREPLY_STATUS || 'false';
const autostatusStatusReplyText = process.env.STATUS_REPLY_TEXT || '✅ Status Viewed By Silva Md';
const autostatusStatusLikeEmojis = process.env.STATUS_LIKE_EMOJIS || '🫟,🫟';

const noPrefixWords = ['none', 'null', 'nil', 'off', 'empty', 'no', 'noprefix'];
const rawPrefix = (process.env.PREFIX || '').trim();
const botPrefix = noPrefixWords.includes(rawPrefix.toLowerCase()) ? '' : (rawPrefix || '.');
// Owner-facing display name; functional keith* identifiers remain unchanged.
const botAuthor = "SILVA";
const defaultSilvaMdBrand = getSilvaMdBrand();
const botexpiration = process.env.BOT_EXPIRATION_DATE || "11/03/2140";
const botUrl = process.env.BOT_PIC || "https://host.silvatech.co.ke/silvame.png";
const botGurl = process.env.BOT_GURL || "https://github.com/SilvaTechB/silva-md-bot";
const botTimezone = process.env.BOT_TIMEZONE || "Africa/Nairobi";
// Fancy branding is intentional and takes precedence over static BOTNAME/BOT_PACKNAME
// environment values so stale deployment settings cannot replace the shuffled brand.
const botBotname = defaultSilvaMdBrand;
const botPackname = defaultSilvaMdBrand;
const botMode = process.env.BOT_MODE || "public";
const botSessionName = process.env.BOT_SESSION_NAME || "silva-md";
const autosocialdownload = process.env.AUTO_SOCIAL_DOWNLOAD || "false";
const autogreytick = String(process.env.AUTO_GREY_TICK || 'false').toLowerCase() === 'true';

const { Sequelize } = require('sequelize');
const DATABASE_URL = process.env.DATABASE_URL || './database.db';

const database = DATABASE_URL === './database.db'
    ? new Sequelize({
        dialect: 'sqlite',
        storage: DATABASE_URL,
        logging: false,
        // Many plugins init/write tables concurrently at startup; a single
        // connection + busy timeout prevents SQLITE_BUSY: database is locked.
        pool: { max: 1, min: 0, acquire: 60000, idle: 10000 },
        retry: { max: 10 },
        hooks: {
          afterConnect: async (connection) => {
            const run = (sql) => new Promise((resolve) => {
              if (typeof connection.run === 'function') connection.run(sql, () => resolve());
              else resolve();
            });
            await run('PRAGMA journal_mode=WAL;');
            await run('PRAGMA busy_timeout=30000;');
            await run('PRAGMA synchronous=NORMAL;');
          },
        },
      })
    : new Sequelize(DATABASE_URL, {
        dialect: 'postgres',
        ssl: true,
        protocol: 'postgres',
        dialectOptions: {
          ssl: { require: true, rejectUnauthorized: false },
        },
        logging: false,
      });

// Sequelize's alter-sync on SQLite rebuilds tables via *_backup copies and crashes if one is left over.
if (database.getDialect() === 'sqlite') {
  const define = database.define.bind(database);
  database.define = (...args) => {
    const model = define(...args);
    const sync = model.sync.bind(model);
    model.sync = (options = {}) => sync({ ...options, alter: false });
    return model;
  };
}

module.exports = {
  database,
  dev,
  sessionId,
  session,
  waUsername,
  devUsernames,
  autostatusAutoviewStatus,
  autostatusAutoLikeStatus,
  autostatusAutoReplyStatus,
  autostatusStatusReplyText,
  autostatusStatusLikeEmojis,
  botPrefix,
  noPrefixWords,
  botAuthor,
  autosocialdownload,
  botUrl,
  botGurl,
  botTimezone,
  botBotname,
  botexpiration,
  botPackname,
  botMode,
  botSessionName,
  autogreytick
};
