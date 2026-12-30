'use strict';
// Silva MD loader: resolve remote-us main HEAD via GitHub API, then fetch
// index.js raw at that exact commit SHA. Branch raw URLs are CDN-cached
// (Cache-Control max-age=300), so a restart right after a remote push can
// load the previous build. A commit-pinned raw URL is immutable and
// bypasses that cache entirely. Falls back to cache-busted branch raw.
const axios = require('axios');
const crypto = require('crypto');

const REPO = 'SilvaTechN/remote-us';
const BRANCH_RAW = `https://raw.githubusercontent.com/${REPO}/refs/heads/main/index.js`;
const bust = (url) => `${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`;
const noCache = { headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache', 'User-Agent': 'SilvaMD-Loader' } };

async function fetchRemote() {
  let url = null;
  try {
    const ref = await axios.get(`https://api.github.com/repos/${REPO}/git/ref/heads/main`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'SilvaMD-Loader' },
      timeout: 15000,
    });
    const sha = ref.data?.object?.sha;
    if (sha) url = `https://raw.githubusercontent.com/${REPO}/${sha}/index.js`;
    console.log(`[Loader] remote-us main HEAD=${sha || 'unknown'}`);
  } catch (e) {
    console.error('[Loader] HEAD resolve failed, falling back to branch raw:', e.message || e);
  }
  const target = url || bust(BRANCH_RAW);
  const script = await axios.get(target, { ...noCache, timeout: 30000, responseType: 'text', transformResponse: [(d) => d] });
  const code = typeof script.data === 'string' ? script.data : String(script.data);
  const hash = crypto.createHash('sha256').update(code).digest('hex').slice(0, 12);
  const version = (code.match(/remote version=([^\s'"]+)/) || [])[1] || 'unknown';
  console.log(`[Loader] remote index.js url=${target} bytes=${code.length} sha256=${hash} version=${version}`);
  eval(code);
}

fetchRemote().catch((error) => console.error('[Loader] Error:', error.message || error));
