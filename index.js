'use strict';
// Silva MD loader: fetches remote-us index.html, follows the INDEX
// link to remote index.js and evals it. Cache-busting query +
// no-cache headers are REQUIRED: raw.githubusercontent.com caches
// ~5 minutes, so a restart right after a remote push otherwise
// loads the previous build (autolike old-format incident 2026-12-27).
const axios = require('axios');
const cheerio = require('cheerio');
const crypto = require('crypto');

const INDEX_HTML = 'https://raw.githubusercontent.com/SilvaTechN/remote-us/refs/heads/main/index.html';
const bust = (url) => `${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`;
const noCache = { headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } };

async function fetchAlphaUrl() {
  try {
    const page = await axios.get(bust(INDEX_HTML), noCache);
    const $ = cheerio.load(page.data);
    const href = $("a:contains('INDEX')").attr('href');
    if (!href) throw new Error('INDEX not found on the webpage.❌');
    console.log('File fetched successfully ✅✅:');
    const script = await axios.get(bust(href), noCache);
    const code = typeof script.data === 'string' ? script.data : String(script.data);
    const sha = crypto.createHash('sha256').update(code).digest('hex').slice(0, 12);
    console.log(`[Loader] remote index.js url=${href} bytes=${code.length} sha256=${sha}`);
    console.log('Script loaded successfully✅✅!');
    eval(code);
    console.log('JID verified:', verifyJid('silva@s.whatsapp.net'));
  } catch (error) {
    console.error('❌Error:', error.message || error);
  }
}

function verifyJid(jid) {
  if (!jid.endsWith('@s.whatsapp.net')) {
    console.error('Invalid JID format❌:', jid);
    return false;
  }
  console.log('Your verified JID:', jid);
  return true;
}

fetchAlphaUrl();
