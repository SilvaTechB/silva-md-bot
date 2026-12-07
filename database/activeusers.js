// In-memory active-user tracking shim. The counters themselves live in
// index.js (global.activeUserStore), which calls global.trackMessage on every
// group message. This module just exposes the same data in the shape the
// Group.js commands expect.
function getActiveUsers(groupJid, limit = 30) {
    if (typeof global.getActiveUsers !== 'function') return [];
    return global.getActiveUsers(groupJid, limit).map(entry => ({
        userJid: entry.jid,
        messageCount: entry.count,
        lastSeen: entry.lastSeen
    }));
}

function getInactiveUsers(groupJid, minutes = 30) {
    if (typeof global.getActiveUsers !== 'function') return [];
    const cutoff = Date.now() - minutes * 60 * 1000;
    const all = global.getActiveUsers(groupJid, Number.MAX_SAFE_INTEGER)
        .filter(entry => !entry.lastSeen || entry.lastSeen < cutoff)
        .map(entry => ({
            userJid: entry.jid,
            messageCount: entry.count,
            lastSeen: entry.lastSeen
        }));
    all.sort((a, b) => a.lastSeen - b.lastSeen);
    return all;
}

function clearActiveUser(groupJid, userJid) {
    if (global.activeUserStore?.has(groupJid)) {
        global.activeUserStore.get(groupJid).delete(userJid);
    }
}

function clearAllActiveUsers(groupJid) {
    if (groupJid) {
        global.activeUserStore?.delete(groupJid);
    } else {
        global.activeUserStore?.clear();
    }
}

module.exports = { getActiveUsers, getInactiveUsers, clearActiveUser, clearAllActiveUsers };
