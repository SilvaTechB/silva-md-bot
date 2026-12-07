const { DataTypes } = require('sequelize');
const { database } = require('../settings');

const AntiStatusPostDB = database.define('antistatuspost', {
    groupJid: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    groupName: {
        type: DataTypes.STRING,
        allowNull: true
    },
    status: {
        type: DataTypes.ENUM('off', 'on'),
        defaultValue: 'off',
        allowNull: false
    },
    action: {
        type: DataTypes.ENUM('warn', 'delete', 'remove'),
        defaultValue: 'warn',
        allowNull: false
    },
    warn_limit: {
        type: DataTypes.INTEGER,
        defaultValue: 3,
        allowNull: false
    }
}, {
    timestamps: true
});

// Store warn counts in memory per user per group
const statusPostWarnCounts = new Map(); // Key: `${groupJid}:${userJid}`

async function initAntiStatusPostDB() {
    try {
        await AntiStatusPostDB.sync({ alter: true });
        console.log('AntiStatusPost table ready');
    } catch (error) {
        console.error('Error initializing AntiStatusPost table:', error);
        throw error;
    }
}

async function getAntiStatusPostSettings(groupJid) {
    try {
        if (!groupJid) return null;

        const [settings] = await AntiStatusPostDB.findOrCreate({
            where: { groupJid: groupJid },
            defaults: {
                groupJid: groupJid,
                status: 'off',
                action: 'warn',
                warn_limit: 3
            }
        });
        return settings;
    } catch (error) {
        console.error('Error getting anti-status-post settings:', error);
        return null;
    }
}

async function updateAntiStatusPostSettings(groupJid, updates) {
    try {
        const settings = await getAntiStatusPostSettings(groupJid);
        if (!settings) return null;
        return await settings.update(updates);
    } catch (error) {
        console.error('Error updating anti-status-post settings:', error);
        return null;
    }
}

async function getAllAntiStatusPostGroups() {
    try {
        const settings = await AntiStatusPostDB.findAll({
            where: { status: 'on' },
            order: [['updatedAt', 'DESC']]
        });
        return settings;
    } catch (error) {
        console.error('Error getting all anti-status-post groups:', error);
        return [];
    }
}

function getStatusPostWarnCount(groupJid, userJid) {
    const key = `${groupJid}:${userJid}`;
    return statusPostWarnCounts.get(key) || 0;
}

function incrementStatusPostWarnCount(groupJid, userJid) {
    const key = `${groupJid}:${userJid}`;
    const current = getStatusPostWarnCount(groupJid, userJid);
    statusPostWarnCounts.set(key, current + 1);
    return current + 1;
}

function resetStatusPostWarnCount(groupJid, userJid) {
    const key = `${groupJid}:${userJid}`;
    statusPostWarnCounts.delete(key);
}

function clearAllStatusPostWarns(groupJid) {
    for (const key of statusPostWarnCounts.keys()) {
        if (key.startsWith(`${groupJid}:`)) {
            statusPostWarnCounts.delete(key);
        }
    }
}

function clearAllGroupsStatusPostWarns() {
    statusPostWarnCounts.clear();
}

async function toggleAntiStatusPost(groupJid, groupName, status, action = 'warn', warn_limit = 3) {
    try {
        const [settings, created] = await AntiStatusPostDB.findOrCreate({
            where: { groupJid: groupJid },
            defaults: {
                groupJid: groupJid,
                groupName: groupName,
                status: status,
                action: action,
                warn_limit: warn_limit
            }
        });

        if (!created) {
            await settings.update({
                status: status,
                action: action,
                warn_limit: warn_limit,
                groupName: groupName // Update group name in case it changed
            });
        }

        return settings;
    } catch (error) {
        console.error('Error toggling anti-status-post:', error);
        return null;
    }
}

module.exports = {
    initAntiStatusPostDB,
    getAntiStatusPostSettings,
    updateAntiStatusPostSettings,
    getAllAntiStatusPostGroups,
    getStatusPostWarnCount,
    incrementStatusPostWarnCount,
    resetStatusPostWarnCount,
    clearAllStatusPostWarns,
    clearAllGroupsStatusPostWarns,
    toggleAntiStatusPost,
    AntiStatusPostDB
};
