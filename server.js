'use strict';
/* AI 之家 — 从零创造、训练你的角色 AI，并让它们住在这里（零依赖，Node 22+） */
const http = require('http');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { q } = require('./src/db');
const ai = require('./src/ai');
const trainer = require('./src/trainer');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

/* ---------- 速率限制 ---------- */
const buckets = new Map();
function rateLimit(ip, cost = 1) {
  const now = Date.now();
  let b = buckets.get(ip);
  if (!b) { b = { tokens: 30, last: now }; buckets.set(ip, b); }
  b.tokens = Math.min(30, b.tokens + ((now - b.last) / 1000) * 0.5);
  b.last = now;
  if (b.tokens < cost) return false;
  b.tokens -= cost;
  return true;
}

/* ---------- 认证 ---------- */
function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 32).toString('hex');
}
const SESSION_SECRET = process.env.SESSION_SECRET || 'aihome-fallback-secret-v1';
function signToken(userId, username) {
  const payload = `${userId}.${encodeURIComponent(username)}.${Date.now() + 365 * 86400000}`;
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  return `v1.${payload}.${sig}`;
}
function verifySignedToken(tok) {
  const parts = tok.split('.');
  if (parts.length !== 5 || parts[0] !== 'v1') return null;
  const expect = crypto.createHmac('sha256', SESSION_SECRET).update(parts.slice(1, 4).join('.')).digest('hex');
  const a = Buffer.from(parts[4]);
  const b = Buffer.from(expect);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  if (Number(parts[3]) < Date.now()) return null;
  return { id: Number(parts[1]), username: decodeURIComponent(parts[2]) };
}
function createSession(userId, username) {
  const token = signToken(userId, username);
  q.run(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?,?,datetime('now','+365 days'))`, token, userId);
  return token;
}
function getToken(req) {
  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const cookies = (req.headers.cookie || '').split(';').map(s => s.trim().split('=').map(decodeURIComponent));
  return bearer || (cookies.find(c => c[0] === 'aih_session') || [])[1] || null;
}
function getUser(req) {
  const tok = getToken(req);
  if (!tok) return null;
  const row = q.get(`SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > datetime('now')`, tok);
  if (row) {
    q.run(`UPDATE sessions SET expires_at = datetime('now','+365 days') WHERE token = ?`, tok);
    return row;
  }
  if (q.get(`SELECT 1 FROM revoked_tokens WHERE token = ?`, tok)) return null;
  const st = verifySignedToken(tok);
  if (!st) return null;
  let u = q.get(`SELECT * FROM users WHERE id = ?`, st.id);
  if (!u) {
    q.run(`INSERT INTO users (id, username, pass_hash, salt) VALUES (?,?,?,?)`, st.id, st.username, '', '');
    u = q.get(`SELECT * FROM users WHERE id = ?`, st.id);
  }
  return u;
}

function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}
function readBody(req, limit = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('body too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch { resolve({}); } });
    req.on('error', reject);
  });
}

/* ---------- 路由 ---------- */
const routes = [];
function route(method, pattern, handler, opts = {}) {
  const names = [];
  const rx = new RegExp('^' + pattern.replace(/:[a-zA-Z]+/g, m => { names.push(m.slice(1)); return '([^/]+)'; }) + '$');
  routes.push({ method, rx, names, handler, auth: opts.auth !== false });
}

route('POST', '/api/register', async (req, res, p, body) => {
  const { username, password } = body;
  if (!username || !password || String(password).length < 6) return json(res, 400, { error: '用户名必填，密码至少 6 位' });
  if (!/^[a-zA-Z0-9_\u4e00-\u9fff]{2,24}$/.test(username)) return json(res, 400, { error: '用户名只允许 2-24 位字母/数字/下划线/中文' });
  const existing = q.get(`SELECT * FROM users WHERE username = ?`, username);
  if (existing && existing.pass_hash) return json(res, 409, { error: '用户名已存在' });
  const salt = crypto.randomBytes(16).toString('hex');
  let u;
  if (existing) {
    q.run(`UPDATE users SET pass_hash = ?, salt = ? WHERE id = ?`, hashPassword(password, salt), salt, existing.id);
    u = q.get(`SELECT id, username FROM users WHERE id = ?`, existing.id);
  } else {
    q.run(`INSERT INTO users (username, pass_hash, salt) VALUES (?,?,?)`, username, hashPassword(password, salt), salt);
    u = q.get(`SELECT id, username FROM users WHERE username = ?`, username);
  }
  const token = createSession(u.id, u.username);
  res.setHeader('Set-Cookie', `aih_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`);
  json(res, 200, { user: u, token });
}, { auth: false });

route('POST', '/api/login', async (req, res, p, body) => {
  const u = q.get(`SELECT * FROM users WHERE username = ?`, body.username || '');
  if (!u || hashPassword(body.password || '', u.salt) !== u.pass_hash) return json(res, 401, { error: '用户名或密码错误' });
  const token = createSession(u.id, u.username);
  res.setHeader('Set-Cookie', `aih_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`);
  json(res, 200, { user: { id: u.id, username: u.username }, token });
}, { auth: false });

route('POST', '/api/logout', async (req, res) => {
  const tok = getToken(req);
  if (tok) {
    q.run(`DELETE FROM sessions WHERE token = ?`, tok);
    q.run(`INSERT OR IGNORE INTO revoked_tokens (token) VALUES (?)`, tok);
  }
  res.setHeader('Set-Cookie', 'aih_session=; Path=/; Max-Age=0');
  json(res, 200, { ok: true });
});

route('GET', '/api/me', async (req, res, p, b, user) => json(res, 200, { user: user ? { id: user.id, username: user.username } : null }), { auth: false });

/* --- AI 住户 --- */
function ownedBot(user, id) {
  return q.get(`SELECT * FROM bots WHERE id = ? AND user_id = ?`, id, user.id) || null;
}

route('GET', '/api/bots', async (req, res, p, b, user) => {
  json(res, 200, { bots: q.all(`SELECT b.*, (SELECT COUNT(*) FROM bot_training t WHERE t.bot_id = b.id) AS training_count FROM bots b WHERE b.user_id = ? ORDER BY b.updated_at DESC`, user.id) });
});

route('POST', '/api/bots', async (req, res, p, body, user) => {
  const name = (body.name || '').trim();
  if (!name) return json(res, 400, { error: '先给你的 AI 起个名字' });
  const r = q.run(`INSERT INTO bots (user_id, name, avatar, persona, tone, greeting, knowledge, language, temperature, auto_learn)
    VALUES (?,?,?,?,?,?,?,?,?,?)`,
    user.id, name.slice(0, 60), String(body.avatar || '🤖').slice(0, 8),
    (body.persona || '').slice(0, 4000), (body.tone || '').slice(0, 2000),
    (body.greeting || '').slice(0, 500), (body.knowledge || '').slice(0, 8000),
    body.language === 'en' ? 'en' : 'zh',
    Math.max(0, Math.min(2, Number(body.temperature) || 0.9)), body.auto_learn === false ? 0 : 1);
  json(res, 200, { bot: q.get(`SELECT * FROM bots WHERE id = ?`, Number(r.lastInsertRowid)) });
});

route('POST', '/api/bots/import', async (req, res, p, body, user) => {
  try {
    const { bot, count } = trainer.importBrain(user.id, body.brain || body);
    json(res, 200, { bot, imported: count });
  } catch (e) {
    json(res, 400, { error: e.message });
  }
});

route('GET', '/api/bots/:id', async (req, res, p, b, user) => {
  const bot = ownedBot(user, p.id);
  if (!bot) return json(res, 404, { error: 'AI 不存在' });
  json(res, 200, {
    bot,
    training: q.all(`SELECT * FROM bot_training WHERE bot_id = ? ORDER BY id DESC LIMIT 500`, bot.id),
    messages: q.all(`SELECT * FROM bot_messages WHERE bot_id = ? ORDER BY id DESC LIMIT 100`, bot.id).reverse(),
  });
});

route('PATCH', '/api/bots/:id', async (req, res, p, body, user) => {
  const bot = ownedBot(user, p.id);
  if (!bot) return json(res, 404, { error: 'AI 不存在' });
  const fields = ['name', 'avatar', 'persona', 'tone', 'greeting', 'knowledge', 'language', 'temperature', 'auto_learn'];
  for (const f of fields) if (f in body) {
    let v = body[f];
    if (f === 'name') { v = String(v).trim().slice(0, 60); if (!v) return json(res, 400, { error: '名字不能为空' }); }
    else if (f === 'avatar') v = String(v).slice(0, 8);
    else if (f === 'language') v = v === 'en' ? 'en' : 'zh';
    else if (f === 'temperature') v = Math.max(0, Math.min(2, Number(v) || 0.9));
    else if (f === 'auto_learn') v = v ? 1 : 0;
    else v = String(v).slice(0, 8000);
    q.run(`UPDATE bots SET ${f} = ? WHERE id = ?`, v, bot.id);
  }
  q.run(`UPDATE bots SET updated_at = datetime('now') WHERE id = ?`, bot.id);
  json(res, 200, { bot: q.get(`SELECT * FROM bots WHERE id = ?`, bot.id) });
});

route('DELETE', '/api/bots/:id', async (req, res, p, b, user) => {
  const bot = ownedBot(user, p.id);
  if (!bot) return json(res, 404, { error: 'AI 不存在' });
  q.run(`DELETE FROM bots WHERE id = ?`, bot.id);
  json(res, 200, { ok: true });
});

route('POST', '/api/bots/:id/train', async (req, res, p, body, user) => {
  const bot = ownedBot(user, p.id);
  if (!bot) return json(res, 404, { error: 'AI 不存在' });
  const kind = trainer.KINDS.includes(body.kind) ? body.kind : 'qa';
  const output = (body.output || '').trim();
  if (!output) return json(res, 400, { error: '要教的内容不能为空' });
  const input = (body.input || '').slice(0, 2000);
  const dup = q.get(`SELECT id FROM bot_training WHERE bot_id = ? AND kind = ? AND input = ? AND output = ?`, bot.id, kind, input, output.slice(0, 4000));
  if (dup) return json(res, 200, { ok: true, duplicate: true, id: dup.id });
  const r = q.run(`INSERT INTO bot_training (bot_id, kind, input, output, weight) VALUES (?,?,?,?,?)`,
    bot.id, kind, input, output.slice(0, 4000), Math.max(1, Math.min(10, Number(body.weight) || (kind === 'qa' ? 8 : 5))));
  q.run(`UPDATE bots SET updated_at = datetime('now') WHERE id = ?`, bot.id);
  json(res, 200, { ok: true, id: Number(r.lastInsertRowid) });
});

route('DELETE', '/api/training/:id', async (req, res, p, b, user) => {
  const t = q.get(`SELECT t.* FROM bot_training t JOIN bots b ON b.id = t.bot_id WHERE t.id = ? AND b.user_id = ?`, p.id, user.id);
  if (!t) return json(res, 404, { error: '训练数据不存在' });
  q.run(`DELETE FROM bot_training WHERE id = ?`, t.id);
  json(res, 200, { ok: true });
});

route('DELETE', '/api/bots/:id/messages', async (req, res, p, b, user) => {
  const bot = ownedBot(user, p.id);
  if (!bot) return json(res, 404, { error: 'AI 不存在' });
  q.run(`DELETE FROM bot_messages WHERE bot_id = ?`, bot.id);
  json(res, 200, { ok: true });
});

route('POST', '/api/bots/:id/chat', async (req, res, p, body, user) => {
  const bot = ownedBot(user, p.id);
  if (!bot) return json(res, 404, { error: 'AI 不存在' });
  const text = (body.text || '').slice(0, 4000).trim();
  if (!text) return json(res, 400, { error: '说点什么吧' });
  const history = q.all(`SELECT role, content FROM bot_messages WHERE bot_id = ? ORDER BY id DESC LIMIT 20`, bot.id).reverse();
  let reply;
  try {
    reply = await ai.chat(trainer.buildMessages(bot, history, text), { temperature: bot.temperature });
  } catch (e) {
    return json(res, 502, { error: e.message });
  }
  reply = String(reply || '').trim().slice(0, 8000);
  q.run(`INSERT INTO bot_messages (bot_id, role, content) VALUES (?,?,?)`, bot.id, 'user', text);
  q.run(`INSERT INTO bot_messages (bot_id, role, content) VALUES (?,?,?)`, bot.id, 'bot', reply);
  let learned = false;
  if (bot.auto_learn) {
    const dup = q.get(`SELECT id FROM bot_training WHERE bot_id = ? AND input = ? AND output = ?`, bot.id, text, reply);
    if (!dup) {
      q.run(`INSERT INTO bot_training (bot_id, kind, input, output, weight) VALUES (?,?,?,?,?)`, bot.id, 'chat', text, reply, 3);
      learned = true;
    }
  }
  q.run(`UPDATE bots SET updated_at = datetime('now') WHERE id = ?`, bot.id);
  json(res, 200, { reply, learned });
});

route('GET', '/api/bots/:id/export', async (req, res, p, b, user) => {
  const bot = ownedBot(user, p.id);
  if (!bot) return json(res, 404, { error: 'AI 不存在' });
  const brain = trainer.exportBrain(bot);
  const fname = encodeURIComponent(`brain-${bot.id}-${bot.name}.json`);
  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Disposition': `attachment; filename="brain-${bot.id}.json"; filename*=UTF-8''${fname}`,
  });
  res.end(JSON.stringify(brain, null, 2));
});

/* ---------- 静态文件 ---------- */
function serveStatic(req, res) {
  let urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';
  const file = path.join(PUBLIC_DIR, path.normalize(urlPath).replace(/^(\.\.[\/\\])+/, ''));
  if (!file.startsWith(PUBLIC_DIR)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not Found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'x').split(',')[0].trim();
  try {
    const urlPath = (req.url || '/').split('?')[0];
    if (!urlPath.startsWith('/api/')) return serveStatic(req, res);
    if (!rateLimit(ip, urlPath.includes('/chat') ? 4 : 1)) {
      return json(res, 429, { error: '请求太频繁，请稍后再试' });
    }
    const match = routes.find(r => r.method === req.method && r.rx.test(urlPath));
    if (!match) return json(res, 404, { error: '接口不存在' });
    const m = urlPath.match(match.rx);
    const params = {};
    match.names.forEach((n, i) => params[n] = m[i + 1]);
    const user = getUser(req);
    if (match.auth && !user) return json(res, 401, { error: '请先登录' });
    const body = ['POST', 'PATCH', 'PUT'].includes(req.method) ? await readBody(req) : {};
    await match.handler(req, res, params, body, user);
  } catch (e) {
    console.error('[error]', req.method, req.url, e.message);
    if (!res.headersSent) json(res, 500, { error: '服务器内部错误' });
  }
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`AI 之家 running at http://localhost:${PORT}`));
}
module.exports = { server };
