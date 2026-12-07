const fs = require('fs-extra');
const path = require('path');

if (fs.existsSync('set.env')) {
    require('dotenv').config({ path: __dirname + '/set.env' });
}

const session = process.env.SESSION || '';
const sessionId = process.env.SESSION_ID || '';
const legacyOwnerNumbers = new Set(['254748387614', '254748387615', '254110190196', '254796299159', '254752925938', '254140480956', '254786989022', '254743995989']);
const configuredOwnerNumber = String(process.env.OWNER_NUMBER || '').replace(/\D/g, '');
const dev = configuredOwnerNumber && !legacyOwnerNumbers.has(configuredOwnerNumber) ? configuredOwnerNumber : '254755257907';

const configuredWaUsername = (process.env.WHATSAPP_USERNAME || '').trim().replace(/^@/, '').toLowerCase();
const waUsername = ['keithkeizzah', 'keizzah4189', 'keithkeizzah'].includes(configuredWaUsername) ? '' : configuredWaUsername;

const legacyOwnerUsernames = new Set(['keithkeizzah', 'keizzah4189', 'keizzahkeith', 'veske_rs']);
const devUsernames = process.env.DEV_USERNAMES
    ? process.env.DEV_USERNAMES.split(',').map(u => u.trim().replace(/^@/, '').toLowerCase()).filter(u => u && !legacyOwnerUsernames.has(u))
    : [];

const autostatusAutoviewStatus = process.env.AUTOVIEW_STATUS || 'true';
const autostatusAutoLikeStatus = process.env.AUTOLIKE_STATUS || 'false';
const autostatusAutoReplyStatus = process.env.AUTOREPLY_STATUS || 'false';
const autostatusStatusReplyText = process.env.STATUS_REPLY_TEXT || '✅ Status Viewed By SILVA-MD';
const autostatusStatusLikeEmojis = process.env.STATUS_LIKE_EMOJIS || '🫟,🫟';

const noPrefixWords = ['none', 'null', 'nil', 'off', 'empty', 'no', 'noprefix'];
const rawPrefix = (process.env.PREFIX || '').trim();
const botPrefix = noPrefixWords.includes(rawPrefix.toLowerCase()) ? '' : (rawPrefix || '.');
const configuredOwnerName = (process.env.OWNER_NAME || '').trim();
const botAuthor = configuredOwnerName && !/^keith(?:[\s-]*md)?$/i.test(configuredOwnerName) ? configuredOwnerName : 'SILVA TECH';
const botexpiration = process.env.BOT_EXPIRATION_DATE || "11/03/2040";
const defaultBotImage = 'https://host.silvatech.co.ke/silvame.png';
const configuredBotImage = (process.env.BOT_PIC || '').trim();
const botUrl = configuredBotImage && !configuredBotImage.includes('0d81ac6b1fb1') ? configuredBotImage : defaultBotImage;
const defaultBotGurl = 'https://github.com/SilvaTechB/silva-md-bot';
const configuredBotGurl = (process.env.BOT_GURL || '').trim();
const botGurl = configuredBotGurl && !/github\.com\/(?:kkeizza|kkeizzah25|Keithkeizzah)/i.test(configuredBotGurl) ? configuredBotGurl : defaultBotGurl;
const botTimezone = process.env.BOT_TIMEZONE || "Africa/Nairobi";
const configuredBotName = (process.env.BOTNAME || '').trim();
const botBotname = configuredBotName && !/^keith[\s-]*md$/i.test(configuredBotName) ? configuredBotName : 'SILVA-MD';
const configuredPackname = (process.env.BOT_PACKNAME || '').trim();
const botPackname = configuredPackname && !/^keith[\s-]*md$/i.test(configuredPackname) ? configuredPackname : 'SILVA-MD';
const botMode = process.env.BOT_MODE || "public";
const configuredSessionName = (process.env.BOT_SESSION_NAME || '').trim();
const botSessionName = configuredSessionName && !/^keith[\s-]*md$/i.test(configuredSessionName) ? configuredSessionName : 'SILVA-MD';
const autosocialdownload = process.env.AUTO_SOCIAL_DOWNLOAD || "false";
const autogreytick = String(process.env.AUTO_GREY_TICK || 'false').toLowerCase() === 'true';

const { Sequelize } = require('sequelize');
const DATABASE_URL = process.env.DATABASE_URL || './database.db';

const database = DATABASE_URL === './database.db'
    ? new Sequelize({
        dialect: 'sqlite',
        storage: DATABASE_URL,
        logging: false,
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

module.exports = {
  database,
  dev,
  session,
  sessionId,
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
