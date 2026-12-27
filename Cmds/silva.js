'use strict';
// Cmds loader: fetches remote-us index.html once, then each named
// Cmds/*.js link and evals it. Cache-busting required (raw CDN
// caches ~5 min; restart after a push must load the new build).
const axios = require('axios');
const cheerio = require('cheerio');
const crypto = require('crypto');

const INDEX_HTML = 'https://raw.githubusercontent.com/SilvaTechN/remote-us/refs/heads/main/index.html';
const bust = (url) => `${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`;
const noCache = { headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } };
const SCRIPTS = ['AI','ANIME','AUDIOEDIT','AUTOBIO','AUTOREACT','AUTOREAD','BUGMENU','BUGS','CHATBOT','CODING','CONVACORD','CONVERT','DOWNLOAD','DOWNLOAD2','EDITING','EVENTS','FANCY','FUN','GAMES','GCF','GENERAL','GPT','GREET','GROUP','IMAGE','LIST','LOGO','LOGO2','MENU','MODS','NOTES','OWNER','PRESENCE','RANK','REACTION','REPO','SEARCH','SETTINGS','STALK','STICKER','SUDO','SYSTEM','TESTING','TTS','UPDATE','UTILITY','WARN'];

async function loadScripts() {
  let $;
  try {
    const page = await axios.get(bust(INDEX_HTML), noCache);
    $ = cheerio.load(page.data);
  } catch (error) {
    console.error('❌Error fetching index.html:', error.message);
    return;
  }
  for (const name of SCRIPTS) {
    try {
      const href = $(`a:contains("${name}")`).filter((i, el) => $(el).text().trim() === name).attr('href');
      if (!href) throw new Error(`${name} not found on the webpage🚫.`);
      console.log(`${name} URL fetched successfully☑️:`);
      const script = await axios.get(bust(href), noCache);
      const code = typeof script.data === 'string' ? script.data : String(script.data);
      const sha = crypto.createHash('sha256').update(code).digest('hex').slice(0, 12);
      console.log(`[Loader] ${name} bytes=${code.length} sha256=${sha}`);
      eval(code);
      console.log(`${name} script loaded successfully✅`);
    } catch (error) {
      console.error(`❌Error fetching ${name}:`, error.message);
    }
  }
}

loadScripts();
