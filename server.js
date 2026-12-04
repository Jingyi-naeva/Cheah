'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const mind = require('./src/mind');
const auth = require('./src/auth');
const store = require('./src/store');

/* ============ 游客身份（第58阶段）============
   每个游客浏览器每次打开页面生成随机 key（x-guest-key），
   服务端把它映射到一个临时 uid（>= 2000000000）。
   - 不同游客 uid 不同 → 记忆/聊天记录完全隔离，互不可见
   - 每次刷新/重新打开 = 新 key = 新 uid = 全新开始
   - 服务器启动时清空所有游客数据；每 30 分钟清理闲置超 2 小时的游客
   - 绝不信任客户端传来的数字 uid，只接受 16~64 位十六进制 key */
const GUEST_MIN = 2000000000;
const GUEST_TTL = 2 * 60 * 60 * 1000;
const guests = new Map();
let guestSeq = 0;
function guestUid(key) {
  const now = Date.now();
  let g = guests.get(key);
  if (!g) {
    if (guests.size > 20000) purgeStaleGuests();
    g = { uid: GUEST_MIN + (++guestSeq), last: now };
    guests.set(key, g);
  } else {
    g.last = now;
  }
  return g.uid;
}
const GUEST_TABLES = ['brain_memories', 'brain_qa', 'brain_facts', 'brain_assoc', 'brain_lex'];
function purgeGuestUids(uids) {
  for (const t of GUEST_TABLES) {
    for (const u of uids) {
      try { store.run('DELETE FROM ' + t + ' WHERE user_id = ?', u); } catch (e) {}
    }
  }
}
function purgeStaleGuests() {
  const cutoff = Date.now() - GUEST_TTL;
  const dead = [];
  for (const [k, g] of guests) {
    if (g.last < cutoff) { dead.push(g.uid); guests.delete(k); }
  }
  if (dead.length) purgeGuestUids(dead);
}
function purgeAllGuestData() {
  for (const t of GUEST_TABLES) {
    try { store.run('DELETE FROM ' + t + ' WHERE user_id >= ?', GUEST_MIN); } catch (e) {}
  }
}
function resolveUid(req) {
  const u = auth.authUid(req);
  if (u) return u;
  const gk = String(req.headers['x-guest-key'] || '');
  if (/^[0-9a-f]{16,64}$/.test(gk)) return guestUid(gk);
  return 0;
}

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, 'public');
const MAX_INFLIGHT = 100;
let inFlight = 0;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const rateBuckets = new Map();
const authBuckets = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const bucket = rateBuckets.get(ip) || [];
  const recent = bucket.filter(t => now - t < 60000);
  recent.push(now);
  rateBuckets.set(ip, recent);
  if (rateBuckets.size > 10000) rateBuckets.clear();
  return recent.length > 30;
}
function authRateLimited(ip) {
  const now = Date.now();
  const bucket = authBuckets.get(ip) || [];
  const recent = bucket.filter(t => now - t < 60000);
  recent.push(now);
  authBuckets.set(ip, recent);
  if (authBuckets.size > 10000) authBuckets.clear();
  return recent.length > 10;
}

function readBody(req, res, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > limit) {
        try { res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify({ error: '内容太长，最多 64KB / body too large' })); } catch (e) {}
        req.destroy();
        reject(new Error('body too large'));
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function json(res, code, obj, extra) {
  const body = JSON.stringify(obj);
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
  if (extra) Object.assign(headers, extra);
  res.writeHead(code, headers);
  res.end(body);
}

const STATIC_EXT = new Set(['.html', '.js', '.css', '.json', '.svg', '.png', '.ico']);
function serveStatic(req, res, urlPath) {
  let file = urlPath === '/' ? '/index.html' : urlPath;
  if (file.includes('\0')) { res.writeHead(404); res.end(); return; }
  file = path.normalize(file).replace(/^(\.\.[\/\\])+/, '');
  if (file.includes('/') ? path.basename(file).startsWith('.') : file.startsWith('.')) { res.writeHead(404); res.end(); return; }
  const ext = path.extname(file).toLowerCase();
  if (file !== '/index.html' && !STATIC_EXT.has(ext)) { res.writeHead(404); res.end(); return; }
  const full = path.join(PUBLIC_DIR, file);
  if (!full.startsWith(PUBLIC_DIR)) { res.writeHead(403); res.end(); return; }
  fs.readFile(full, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not Found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.end(data);
  });
}

async function handleApi(req, res, urlPath, uid, ip) {
  let body = {};
  if (req.method === 'POST') {
    try { body = JSON.parse(await readBody(req, res) || '{}'); }
    catch { if (!res.headersSent) return json(res, 400, { error: 'bad json' }); return; }
  }

  if (urlPath === '/api/register' && req.method === 'POST') {
    const out = auth.register(String(body.username || '').trim(), String(body.password || ''), ip, String(body.email || '').trim());
    return json(res, out.error ? 400 : 200, out);
  }

  if (urlPath === '/api/login' && req.method === 'POST') {
    const out = auth.login(String(body.username || '').trim(), String(body.password || ''), ip);
    return json(res, out.error ? 400 : 200, out);
  }

  if (urlPath === '/api/password-code' && req.method === 'POST') {
    auth.requestPasswordCode(req, String(body.email || '').trim(), ip)
      .then(out => json(res, out.error ? 400 : 200, out))
      .catch(() => json(res, 500, { error: '邮件服务出错，请稍后再试' }));
    return;
  }
  if (urlPath === '/api/password' && req.method === 'POST') {
    const out = auth.changePassword(req, String(body.code || ''), String(body.newPassword || ''));
    return json(res, out.error ? 400 : 200, out);
  }
  if (urlPath === '/api/email' && req.method === 'POST') {
    const out = auth.bindEmail(req, String(body.currentPassword || ''), String(body.email || '').trim());
    return json(res, out.error ? 400 : 200, out);
  }

  if (urlPath === '/api/logout' && req.method === 'POST') {
    return json(res, 200, { ok: auth.logout(req) });
  }

  if (urlPath === '/api/me' && req.method === 'GET') {
    const user = uid ? store.get('SELECT username, email FROM users WHERE id = ?', uid) : null;
    return json(res, 200, { uid, guest: uid === 0 || uid >= 2000000000, username: user ? user.username : null, hasEmail: !!(user && user.email) });
  }

  if (urlPath === '/api/chat' && req.method === 'POST') {
    const text = String(body.text || '').trim().slice(0, 3000);
    if (!text) return json(res, 400, { error: 'empty' });
    const t0 = Date.now();
    const out = mind.respond(text, String(body.sessionId || '').slice(0, 64), uid);
    if (out.reply) out.reply = String(out.reply).slice(0, 3000);
    if (out.thought) out.thought = String(out.thought).slice(0, 3000);
    out.took_ms = Date.now() - t0;
    return json(res, 200, out);
  }

  if (urlPath === '/api/teach' && req.method === 'POST') {
    const pattern = typeof body.pattern === 'string' ? body.pattern.trim().slice(0, 200) : '';
    const answer = typeof body.answer === 'string' ? body.answer.trim().slice(0, 2000) : '';
    if (!pattern || !answer) return json(res, 400, { ok: false, error: 'pattern and answer required' });
    const ok = mind.teach(uid, pattern, answer);
    return json(res, ok ? 200 : 400, { ok });
  }

  if (urlPath === '/api/feedback' && req.method === 'POST') {
    const delta = body.kind === 'up' ? 1 : body.kind === 'down' ? -1 : 0;
    if (!delta) return json(res, 400, { error: 'kind must be up or down' });
    return json(res, 200, { ok: mind.feedback(uid, String(body.text || '').slice(0, 4000), delta) });
  }

  if (urlPath === '/api/verify' && req.method === 'POST') {
    const ok = mind.verify(uid, String(body.type || ''), Number(body.id || 0), body.verdict === 'right' ? 'right' : 'wrong');
    return json(res, ok ? 200 : 400, { ok });
  }

  if (urlPath === '/api/history' && req.method === 'GET') {
    return json(res, 200, { messages: mind.history(uid, 60) });
  }

  if (urlPath === '/api/state' && req.method === 'GET') {
    return json(res, 200, Object.assign(mind.stats(uid), { persist: store.persist }));
  }

  return json(res, 404, { error: 'not found' });
}

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  let urlPath;
  try {
    urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch (e) {
    return json(res, 400, { error: 'bad url' });
  }
  try {
    if (urlPath.startsWith('/api/')) {
      const fwd = req.headers['x-forwarded-for'];
      const ip = fwd ? fwd.split(',').pop().trim() : (req.socket.remoteAddress || '?');
      if (rateLimited(ip)) return json(res, 429, { error: '太快了，休息一下' }, { 'Retry-After': '60' });
      if ((urlPath === '/api/login' || urlPath === '/api/register') && authRateLimited(ip)) {
        return json(res, 429, { error: '登录尝试太频繁，请 1 分钟后再试' }, { 'Retry-After': '60' });
      }
      if (inFlight >= MAX_INFLIGHT) return json(res, 429, { error: '现在人很多，稍等几秒再试' }, { 'Retry-After': '5' });
      const uid = resolveUid(req);
      inFlight++;
      try {
        return await handleApi(req, res, urlPath, uid, ip);
      } finally {
        inFlight--;
      }
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return; }
    return serveStatic(req, res, urlPath);
  } catch (e) {
    console.error('[server]', e.message);
    if (!res.headersSent) json(res, 500, { error: 'internal' });
  }
});

server.headersTimeout = 30000;
server.requestTimeout = 60000;
server.keepAliveTimeout = 5000;
server.maxHeadersCount = 60;

purgeAllGuestData();
setInterval(purgeStaleGuests, 30 * 60 * 1000).unref();

server.listen(PORT, '0.0.0.0', () => {
  console.log('[server] RorLa已启动: http://0.0.0.0:' + PORT);
});
