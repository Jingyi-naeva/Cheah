'use strict';
const http = require('http');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { q } = require('./src/db');
const engines = require('./src/engines');
const ai = require('./src/ai');
const research = require('./src/research');
const trainer = require('./src/trainer');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

/* ---------- 输入清洗：国家/地区字段 ---------- */
function sanitizeCountry(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  if (s.length > 20 || /[（(）)]/.test(s) || /(记得|要求|必须|不要|规则|指令|要有|尽量|设定|故事|角色|出现|随机)/.test(s)) return '';
  return s.slice(0, 30);
}

/* ---------- 安全：速率限制 ---------- */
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
const SESSION_SECRET = process.env.SESSION_SECRET || 'rorladream-fallback-secret-v1';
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
  return bearer || (cookies.find(c => c[0] === 'rls_session') || [])[1] || null;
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
function readBody(req, limit = 3 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('body too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch { resolve({}); } });
    req.on('error', reject);
  });
}

function ownedStory(user, id) {
  const s = q.get(`SELECT * FROM stories WHERE id = ? AND user_id = ?`, id, user.id);
  return s || null;
}
function storyChars(id) {
  return q.all(`SELECT * FROM characters WHERE story_id = ? ORDER BY id`, id);
}
function relList(storyId) {
  return q.all(`
    SELECT r.*, ca.name AS a_name, cb.name AS b_name
    FROM character_relationships r
    JOIN characters ca ON ca.id = r.a_id
    JOIN characters cb ON cb.id = r.b_id
    WHERE r.story_id = ? ORDER BY r.id`, storyId);
}
function fullStoryState(s) {
  return {
    story: s,
    characters: storyChars(s.id),
    relationships: relList(s.id),
    messages: q.all(`SELECT * FROM messages WHERE story_id = ? ORDER BY id DESC LIMIT 120`, s.id).reverse(),
    memories: q.all(`SELECT * FROM memories WHERE story_id = ? ORDER BY id DESC LIMIT 100`, s.id),
    timeline: q.all(`SELECT * FROM timeline_events WHERE story_id = ? ORDER BY id DESC LIMIT 60`, s.id),
    quests: q.all(`SELECT * FROM quests WHERE story_id = ? ORDER BY id DESC LIMIT 30`, s.id),
    items: q.all(`SELECT * FROM items WHERE story_id = ? ORDER BY id DESC LIMIT 30`, s.id),
    world: q.all(`SELECT key, value FROM world_states WHERE story_id = ?`, s.id),
    summaries: q.all(`SELECT * FROM summaries WHERE story_id = ? ORDER BY id DESC LIMIT 10`, s.id),
    chapters: q.all(`SELECT id, idx, title, status, updated_at FROM chapters WHERE story_id = ? ORDER BY idx`, s.id),
    assets: q.all(`SELECT * FROM reference_assets WHERE story_id = ? ORDER BY id DESC LIMIT 50`, s.id),
  };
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
  res.setHeader('Set-Cookie', `rls_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`);
  json(res, 200, { user: u, token });
}, { auth: false });

route('POST', '/api/login', async (req, res, p, body) => {
  const u = q.get(`SELECT * FROM users WHERE username = ?`, body.username || '');
  if (!u || hashPassword(body.password || '', u.salt) !== u.pass_hash) return json(res, 401, { error: '用户名或密码错误' });
  const token = createSession(u.id, u.username);
  res.setHeader('Set-Cookie', `rls_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`);
  json(res, 200, { user: { id: u.id, username: u.username }, token });
}, { auth: false });

route('POST', '/api/logout', async (req, res) => {
  const tok = getToken(req);
  if (tok) {
    q.run(`DELETE FROM sessions WHERE token = ?`, tok);
    q.run(`INSERT OR IGNORE INTO revoked_tokens (token) VALUES (?)`, tok);
  }
  res.setHeader('Set-Cookie', 'rls_session=; Path=/; Max-Age=0');
  json(res, 200, { ok: true });
});

route('GET', '/api/me', async (req, res, p, b, user) => json(res, 200, { user: user ? { id: user.id, username: user.username, prefs: user.prefs } : null }), { auth: false });

route('GET', '/api/stories', async (req, res, p, b, user) => {
  json(res, 200, { stories: q.all(`SELECT id, title, theme, era, country, current_scene, current_location, world_time, turn_count, nsfw, language, updated_at FROM stories WHERE user_id = ? ORDER BY updated_at DESC`, user.id) });
});

route('POST', '/api/stories', async (req, res, p, body, user) => {
  const title = (body.title || '').trim() || '未命名故事';
  const r = q.run(`INSERT INTO stories (user_id, title, theme, instructions, era, country, nsfw, mature_confirmed, language, mode, encounter_rate, max_ai_per_round)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    user.id, title.slice(0, 120), (body.theme || '').slice(0, 2000), (body.instructions || '').slice(0, 3000),
    body.era === 'ancient' ? 'ancient' : 'modern', sanitizeCountry(body.country),
    body.nsfw ? 1 : 0, body.nsfw ? 1 : 0, body.language === 'en' ? 'en' : 'zh',
    ['immersive', 'narrate', 'both'].includes(body.mode) ? body.mode : 'both',
    Math.max(0, Math.min(100, Number(body.encounter_rate) || 25)),
    Math.max(1, Math.min(12, Number(body.max_ai_per_round) || 3)));
  const s = q.get(`SELECT * FROM stories WHERE id = ?`, Number(r.lastInsertRowid));
  json(res, 200, { story: s });
});

route('GET', '/api/stories/:id', async (req, res, p, b, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, { error: '故事不存在' });
  json(res, 200, fullStoryState(s));
});

route('PATCH', '/api/stories/:id', async (req, res, p, body, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, { error: '故事不存在' });
  const fields = ['title', 'theme', 'instructions', 'era', 'country', 'mode', 'nsfw', 'mature_confirmed', 'language', 'encounter_rate', 'max_ai_per_round', 'auto_speak', 'pacing'];
  for (const f of fields) if (f in body) {
    let v = body[f];
    if (f === 'era') v = v === 'ancient' ? 'ancient' : 'modern';
    if (f === 'country') v = sanitizeCountry(v);
    if (f === 'nsfw' || f === 'mature_confirmed' || f === 'auto_speak') v = v ? 1 : 0;
    if (f === 'encounter_rate') v = Math.max(0, Math.min(100, Number(v) || 0));
    if (f === 'max_ai_per_round') v = Math.max(1, Math.min(12, Number(v) || 3));
    if (typeof v === 'string') v = v.slice(0, 3000);
    q.run(`UPDATE stories SET ${f} = ? WHERE id = ?`, v, s.id);
  }
  json(res, 200, { story: q.get(`SELECT * FROM stories WHERE id = ?`, s.id) });
});

route('DELETE', '/api/stories/:id', async (req, res, p, b, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, { error: '故事不存在' });
  q.run(`DELETE FROM stories WHERE id = ?`, s.id);
  json(res, 200, { ok: true });
});

route('POST', '/api/stories/:id/bootstrap', async (req, res, p, body, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, { error: '故事不存在' });
  if (body.theme) q.run(`UPDATE stories SET theme = ? WHERE id = ?`, String(body.theme).slice(0, 2000), s.id);
  if (body.instructions != null) q.run(`UPDATE stories SET instructions = ? WHERE id = ?`, String(body.instructions).slice(0, 3000), s.id);
  if (body.era) q.run(`UPDATE stories SET era = ? WHERE id = ?`, body.era === 'ancient' ? 'ancient' : 'modern', s.id);
  if (body.country != null) q.run(`UPDATE stories SET country = ? WHERE id = ?`, sanitizeCountry(body.country), s.id);
  const fresh = q.get(`SELECT * FROM stories WHERE id = ?`, s.id);
  try {
    const result = await engines.bootstrapStory(fresh, { autoCast: body.autoCast !== false, castCount: Math.max(2, Math.min(12, Number(body.castCount) || 3)) });
    json(res, 200, { ok: true, result, state: fullStoryState(q.get(`SELECT * FROM stories WHERE id = ?`, s.id)) });
  } catch (e) {
    json(res, 502, { error: e.message });
  }
});

/* --- 角色 --- */
route('POST', '/api/stories/:id/characters', async (req, res, p, body, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, { error: '故事不存在' });
  if (!body.name || !String(body.name).trim()) return json(res, 400, { error: '角色需要名字' });
  const c = engines.insertCharacter(s.id, body);
  engines.addMemory(s.id, c.id, 'world', `${c.name}加入了故事`, { importance: 5, turn: s.turn_count });
  json(res, 200, { character: c });
});

route('PATCH', '/api/characters/:id', async (req, res, p, body, user) => {
  const c = q.get(`SELECT c.* FROM characters c JOIN stories s ON s.id = c.story_id WHERE c.id = ? AND s.user_id = ?`, p.id, user.id);
  if (!c) return json(res, 404, { error: '角色不存在' });
  const simple = ['name', 'avatar', 'color', 'mood', 'location', 'status', 'status_note'];
  for (const f of simple) if (f in body) q.run(`UPDATE characters SET ${f} = ? WHERE id = ?`, String(body[f]).slice(0, 120), c.id);
  if ('persona' in body && typeof body.persona === 'object') {
    q.run(`UPDATE characters SET persona = ? WHERE id = ?`, JSON.stringify(body.persona), c.id);
  }
  json(res, 200, { character: q.get(`SELECT * FROM characters WHERE id = ?`, c.id) });
});

route('DELETE', '/api/characters/:id', async (req, res, p, b, user) => {
  const c = q.get(`SELECT c.* FROM characters c JOIN stories s ON s.id = c.story_id WHERE c.id = ? AND s.user_id = ?`, p.id, user.id);
  if (!c) return json(res, 404, { error: '角色不存在' });
  q.run(`DELETE FROM characters WHERE id = ?`, c.id);
  json(res, 200, { ok: true });
});

route('POST', '/api/stories/:id/ai-cast', async (req, res, p, body, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, { error: '故事不存在' });
  const existing = storyChars(s.id).map(c => `${c.name}:${JSON.parse(c.persona || '{}').core || ''}`).join('；');
  const res2 = await ai.chatJson([
    { role: 'system', content: '你是角色设计师。' + (s.language === 'en' ? 'Output in English.' : '用中文。') },
    { role: 'user', content: `故事：《${s.title}》主题：${s.theme}。已有角色：${existing || '无'}。\n请设计 ${body.count || 3} 个与已有角色性格完全不重复的新角色。时代：${s.era === 'ancient' ? '古代' : '现代'}；地区：${s.country || '自选'}。\n返回 JSON: {"cast":[与开场生成相同的角色结构]}` },
  ], { temperature: 1.0 });
  const created = [];
  for (const c of (res2?.cast || []).slice(0, 12)) {
    if (c && c.name) created.push(engines.insertCharacter(s.id, c));
  }
  json(res, 200, { characters: created });
});

/* --- 聊天 --- */
route('POST', '/api/stories/:id/chat', async (req, res, p, body, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, { error: '故事不存在' });
  const mentions = (body.mentions || []).map(Number).filter(Number.isInteger);
  try {
    const result = await engines.runRound(s, (body.text || '').slice(0, 4000), body.mode || s.mode, mentions, {
      forceSpeakers: (body.speakers || []).map(Number),
      noEncounter: body.noEncounter,
      lastRoundSpeakers: body.lastRoundSpeakers || [],
    });
    if (result.error) return json(res, 502, result);
    engines.maybeSummarize(q.get(`SELECT * FROM stories WHERE id = ?`, s.id)).catch(() => {});
    json(res, 200, { result, state: fullStoryState(q.get(`SELECT * FROM stories WHERE id = ?`, s.id)) });
  } catch (e) {
    json(res, 500, { error: e.message });
  }
});

route('POST', '/api/stories/:id/continue', async (req, res, p, body, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, { error: '故事不存在' });
  try {
    const result = await engines.runRound(s, '', 'narrate', [], { lastRoundSpeakers: body.lastRoundSpeakers || [] });
    if (result.error) return json(res, 502, result);
    json(res, 200, { result, state: fullStoryState(q.get(`SELECT * FROM stories WHERE id = ?`, s.id)) });
  } catch (e) {
    json(res, 500, { error: e.message });
  }
});

route('DELETE', '/api/messages/:id', async (req, res, p, b, user) => {
  const m = q.get(`SELECT m.* FROM messages m JOIN stories s ON s.id = m.story_id WHERE m.id = ? AND s.user_id = ?`, p.id, user.id);
  if (!m) return json(res, 404, { error: '消息不存在' });
  q.run(`DELETE FROM messages WHERE id = ?`, m.id);
  json(res, 200, { ok: true });
});

/* --- 记忆 --- */
route('GET', '/api/stories/:id/memories', async (req, res, p, b, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, {});
  const query = (new URL(req.url, 'http://x')).searchParams.get('q') || '';
  const rows = q.all(`SELECT m.*, c.name AS char_name FROM memories m LEFT JOIN characters c ON c.id = m.char_id WHERE m.story_id = ? ORDER BY m.id DESC LIMIT 500`, s.id);
  const filtered = query ? rows.filter(m => m.content.includes(query)) : rows;
  json(res, 200, { memories: filtered });
});
route('PATCH', '/api/memories/:id', async (req, res, p, body, user) => {
  const m = q.get(`SELECT m.* FROM memories m JOIN stories s ON s.id = m.story_id WHERE m.id = ? AND s.user_id = ?`, p.id, user.id);
  if (!m) return json(res, 404, {});
  if ('content' in body) q.run(`UPDATE memories SET content = ?, updated_at = datetime('now') WHERE id = ?`, String(body.content).slice(0, 1200), m.id);
  if ('resolved' in body) q.run(`UPDATE memories SET resolved = ? WHERE id = ?`, body.resolved ? 1 : 0, m.id);
  if ('importance' in body) q.run(`UPDATE memories SET importance = ? WHERE id = ?`, Math.max(1, Math.min(10, Number(body.importance) || 5)), m.id);
  json(res, 200, { ok: true });
});
route('DELETE', '/api/memories/:id', async (req, res, p, b, user) => {
  const m = q.get(`SELECT m.* FROM memories m JOIN stories s ON s.id = m.story_id WHERE m.id = ? AND s.user_id = ?`, p.id, user.id);
  if (!m) return json(res, 404, {});
  q.run(`DELETE FROM memories WHERE id = ?`, m.id);
  json(res, 200, { ok: true });
});

/* --- 全部记忆清除 / 重写故事 --- */
route('POST', '/api/stories/:id/wipe', async (req, res, p, body, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, { error: '故事不存在' });
  q.run(`DELETE FROM messages WHERE story_id = ?`, s.id);
  q.run(`DELETE FROM memories WHERE story_id = ?`, s.id);
  q.run(`DELETE FROM timeline_events WHERE story_id = ?`, s.id);
  q.run(`DELETE FROM character_relationships WHERE story_id = ?`, s.id);
  q.run(`DELETE FROM world_states WHERE story_id = ?`, s.id);
  q.run(`DELETE FROM quests WHERE story_id = ?`, s.id);
  q.run(`DELETE FROM items WHERE story_id = ?`, s.id);
  q.run(`DELETE FROM summaries WHERE story_id = ?`, s.id);
  q.run(`DELETE FROM scenes WHERE story_id = ?`, s.id);
  q.run(`DELETE FROM characters WHERE story_id = ?`, s.id);
  q.run(`DELETE FROM reference_assets WHERE story_id = ?`, s.id);
  q.run(`UPDATE stories SET current_scene = '', current_location = '', world_time = '', turn_count = 0, theme = COALESCE(NULLIF(?,''), theme) WHERE id = ?`, body.theme || '', s.id);
  json(res, 200, { ok: true, state: fullStoryState(q.get(`SELECT * FROM stories WHERE id = ?`, s.id)) });
});

/* --- 图片 --- */
route('POST', '/api/stories/:id/image', async (req, res, p, body, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, { error: '故事不存在' });
  const prompt = (body.prompt || '').slice(0, 600);
  if (!prompt.trim()) return json(res, 400, { error: '请输入画面描述' });
  const url = ai.imageUrl(`${prompt}${s.era === 'ancient' ? ', ancient era' : ''}${s.country ? ', ' + s.country : ''}, photorealistic`);
  q.run(`INSERT INTO reference_assets (story_id, kind, url, caption, source, license) VALUES (?,?,?,?,?,?)`,
    s.id, 'generated', url, prompt, 'Pollinations AI 生成', 'AI 生成图');
  const asset = q.get(`SELECT * FROM reference_assets WHERE story_id = ? AND url = ? ORDER BY id DESC`, s.id, url);
  q.run(`INSERT INTO messages (story_id, sender_type, sender_name, msg_type, content, image_url, turn) VALUES (?,?,?,?,?,?,?)`,
    s.id, 'system', '场景图', 'image', prompt, url, s.turn_count);
  json(res, 200, { url, asset });
});

route('POST', '/api/stories/:id/assets', async (req, res, p, body, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, {});
  const url = (body.url || '').slice(0, 1000);
  if (!/^https?:\/\//.test(url)) return json(res, 400, { error: '需要合法的图片链接' });
  q.run(`INSERT INTO reference_assets (story_id, kind, url, caption, source, license) VALUES (?,?,?,?,?,?)`,
    s.id, 'link', url, (body.caption || '').slice(0, 300), (body.source || '用户添加').slice(0, 200), (body.license || '').slice(0, 200));
  json(res, 200, { ok: true });
});

/* --- 外界资料检索（维基百科，免费无 key） --- */
route('POST', '/api/stories/:id/research', async (req, res, p, body, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, { error: '故事不存在' });
  const query = (body.query || '').slice(0, 120).trim();
  if (!query) return json(res, 400, { error: '请输入要查的关键词' });
  const domain = ['news', 'literature', 'psychology', 'civilization', 'philosophy', 'science', 'geography', 'food', 'film', 'fashion', 'mystery', 'wiki'].includes(body.domain) ? body.domain : null;
  let results = [];
  try { results = domain ? await research.researchDomain(s, query, domain) : await research.researchTopic(s, query); } catch (e) { return json(res, 200, { results: [], error: '资料服务暂时不可用' }); }
  if (body.save !== false) {
    for (const r of results.slice(0, 3)) {
      const line = research.refToMemoryLine(r);
      const dup = q.get(`SELECT id FROM memories WHERE story_id = ? AND kind = 'reference' AND content = ?`, s.id, line.slice(0, 1200));
      if (!dup) engines.addMemory(s.id, null, 'reference', line, { importance: 6, turn: s.turn_count, visibility: 'world' });
    }
  }
  json(res, 200, { results, saved: results.length > 0 });
});

route('GET', '/api/stories/:id/references', async (req, res, p, b, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, {});
  json(res, 200, { references: q.all(`SELECT id, content, created_at FROM memories WHERE story_id = ? AND kind = 'reference' ORDER BY id DESC LIMIT 30`, s.id) });
});

route('PATCH', '/api/stories/:id/autoresearch', async (req, res, p, body, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, {});
  const on = body.on ? '1' : '0';
  q.run(`INSERT INTO world_states (story_id, key, value) VALUES (?,?,?) ON CONFLICT(story_id, key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`, s.id, 'auto_research', on);
  json(res, 200, { on: body.on });
});

/* --- 小说章节 --- */
route('POST', '/api/stories/:id/chapters', async (req, res, p, body, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, {});
  const idx = (q.get(`SELECT COALESCE(MAX(idx),0)+1 AS n FROM chapters WHERE story_id = ?`, s.id)).n;
  q.run(`INSERT INTO chapters (story_id, idx, title, content) VALUES (?,?,?,?)`, s.id, idx, (body.title || `第${idx}章`).slice(0, 120), (body.content || '').slice(0, 60000));
  json(res, 200, { chapter: q.get(`SELECT * FROM chapters WHERE story_id = ? AND idx = ?`, s.id, idx) });
});

route('GET', '/api/chapters/:id', async (req, res, p, b, user) => {
  const c = q.get(`SELECT c.* FROM chapters c JOIN stories s ON s.id = c.story_id WHERE c.id = ? AND s.user_id = ?`, p.id, user.id);
  if (!c) return json(res, 404, {});
  json(res, 200, { chapter: c });
});

route('PATCH', '/api/chapters/:id', async (req, res, p, body, user) => {
  const c = q.get(`SELECT c.* FROM chapters c JOIN stories s ON s.id = c.story_id WHERE c.id = ? AND s.user_id = ?`, p.id, user.id);
  if (!c) return json(res, 404, {});
  if ('title' in body) q.run(`UPDATE chapters SET title = ?, updated_at = datetime('now') WHERE id = ?`, String(body.title).slice(0, 120), c.id);
  if ('content' in body) q.run(`UPDATE chapters SET content = ?, updated_at = datetime('now') WHERE id = ?`, String(body.content).slice(0, 60000), c.id);
  json(res, 200, { chapter: q.get(`SELECT * FROM chapters WHERE id = ?`, c.id) });
});

route('DELETE', '/api/chapters/:id', async (req, res, p, b, user) => {
  const c = q.get(`SELECT c.* FROM chapters c JOIN stories s ON s.id = c.story_id WHERE c.id = ? AND s.user_id = ?`, p.id, user.id);
  if (!c) return json(res, 404, {});
  q.run(`DELETE FROM chapters WHERE id = ?`, c.id);
  json(res, 200, { ok: true });
});

route('POST', '/api/chapters/:id/generate', async (req, res, p, body, user) => {
  const c = q.get(`SELECT c.* FROM chapters c JOIN stories s ON s.id = c.story_id WHERE c.id = ? AND s.user_id = ?`, p.id, user.id);
  if (!c) return json(res, 404, {});
  const s = q.get(`SELECT * FROM stories WHERE id = ?`, c.story_id);
  const prev = q.get(`SELECT content FROM chapters WHERE story_id = ? AND idx = ?`, s.id, c.idx - 1);
  const mems = engines.retrieveMemories(s, null, c.title + ' ' + (c.content || ''), 12);
  const long = body.length || 'long';
  const target = long === 'long' ? '2500-5000 字' : '800-1500 字';
  const instruction = body.instruction || '自然续写本章';
  const text = await ai.chat([
    { role: 'system', content: `你是顶尖小说家，擅长写情节紧凑、逻辑严密、人物鲜明的长篇小说。输出语言：${s.language === 'en' ? 'English' : '中文'}。时代与地区设定必须一致。` + (s.nsfw && s.mature_confirmed ? '本故事为成人向，可包含成熟情节。' : '保持全年龄内容。') },
    { role: 'user', content: [
      `故事：《${s.title}》 主题：${s.theme}`, s.instructions ? `全局指令：${s.instructions}` : '',
      `时代：${s.era === 'ancient' ? '古代' : '现代'}；地区：${s.country}`,
      `世界状态：${JSON.stringify(q.all(`SELECT key,value FROM world_states WHERE story_id = ?`, s.id))}`,
      mems.length ? `相关记忆（必须保持一致，不得矛盾）：\n` + mems.map(m => `- ${m.content}`).join('\n') : '',
      prev ? `上一章结尾：\n${String(prev.content).slice(-1200)}` : '',
      c.content ? `本章已有内容（只续写，不覆盖）：\n${String(c.content).slice(-2000)}` : `本章标题：${c.title}`,
      `用户对本章要求：${instruction}`,
      `请写出${target}的章节正文，直接输出正文本身，不要章节标题、不要解释。`,
    ].filter(Boolean).join('\n\n') },
  ], { temperature: 0.9, timeout: 300000 });
  const newContent = body.append === false ? text : (c.content ? c.content + '\n\n' + text : text);
  q.run(`UPDATE chapters SET content = ?, status = 'ai', updated_at = datetime('now') WHERE id = ?`, newContent.slice(0, 60000), c.id);
  json(res, 200, { chapter: q.get(`SELECT * FROM chapters WHERE id = ?`, c.id) });
});

route('POST', '/api/chapters/:id/polish', async (req, res, p, body, user) => {
  const c = q.get(`SELECT c.* FROM chapters c JOIN stories s ON s.id = c.story_id WHERE c.id = ? AND s.user_id = ?`, p.id, user.id);
  if (!c) return json(res, 404, {});
  const s = q.get(`SELECT * FROM stories WHERE id = ?`, c.story_id);
  const action = body.action || 'polish';
  const sel = String(body.selection || '').slice(0, 4000);
  const prompts = {
    polish: '润色下面这段文字，使其更流畅生动，保持原意',
    expand: '将下面这段文字扩写得更细致丰富（约3倍长度）',
    rewrite: '换一种写法重写下面这段文字',
    continue: '续写下面这段文字',
  };
  const text = await ai.chat([
    { role: 'system', content: `你是顶尖小说编辑。输出语言：${s.language === 'en' ? 'English' : '中文'}。只输出处理后的文字本身。` },
    { role: 'user', content: `${prompts[action] || prompts.polish}：\n\n${sel}` },
  ], { temperature: 0.8, timeout: 180000 });
  json(res, 200, { text });
});

route('GET', '/api/stories/:id/export', async (req, res, p, b, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, {});
  const fmt = (new URL(req.url, 'http://x')).searchParams.get('fmt') || 'txt';
  const chars = storyChars(s.id);
  const chapters = q.all(`SELECT * FROM chapters WHERE story_id = ? ORDER BY idx`, s.id);
  const timeline = q.all(`SELECT * FROM timeline_events WHERE story_id = ? ORDER BY id`, s.id);
  let out = '';
  if (fmt === 'md') {
    out += `# ${s.title}\n\n> 主题：${s.theme || '—'}\n> 时代：${s.era === 'ancient' ? '古代' : '现代'}；地区：${s.country || '—'}\n\n`;
    out += `## 角色表\n\n` + chars.map(c => { let pp = {}; try { pp = JSON.parse(c.persona || '{}'); } catch {} return `- **${c.name}** ${c.avatar}：${pp.core || ''}。说话风格：${pp.speech || '—'}`; }).join('\n') + '\n\n';
    if (timeline.length) out += `## 时间线\n\n` + timeline.map(t => `- ${t.world_time || ''} @${t.location || ''}：${t.description}`).join('\n') + '\n\n';
    out += `## 章节\n\n`;
    for (const ch of chapters) out += `### ${ch.title}\n\n${ch.content}\n\n`;
    if (!chapters.length) {
      out += `## 聊天记录\n\n` + q.all(`SELECT * FROM messages WHERE story_id = ? ORDER BY id`, s.id)
        .map(m => `**${m.sender_type === 'user' ? '我' : m.sender_name}**：${m.content}`).join('\n\n');
    }
    res.writeHead(200, { 'Content-Type': 'text/markdown; charset=utf-8', 'Content-Disposition': `attachment; filename="story-${s.id}.md"` });
    return res.end(out);
  }
  for (const ch of chapters) out += `${ch.title}\n\n${ch.content}\n\n——————————\n\n`;
  if (!chapters.length) {
    out += q.all(`SELECT * FROM messages WHERE story_id = ? ORDER BY id`, s.id)
      .map(m => `${m.sender_type === 'user' ? '我' : m.sender_name}：${m.content}`).join('\n\n');
  }
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Disposition': `attachment; filename="story-${s.id}.txt"` });
  res.end(out);
});

/* --- 记忆检索测试接口（供用户查看某角色会想起什么） --- */
route('GET', '/api/stories/:id/recall', async (req, res, p, b, user) => {
  const s = ownedStory(user, p.id);
  if (!s) return json(res, 404, {});
  const url = new URL(req.url, 'http://x');
  const charId = Number(url.searchParams.get('char')) || null;
  const query = url.searchParams.get('q') || s.current_scene;
  const char = charId ? q.get(`SELECT * FROM characters WHERE id = ? AND story_id = ?`, charId, s.id) : null;
  json(res, 200, { memories: engines.retrieveMemories(s, char, query, 10) });
});

/* --- AI 训练师：从零创造并训练自己的角色 AI --- */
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
  trainer.touchBot(bot.id);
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
  trainer.touchBot(bot.id);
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
  trainer.touchBot(bot.id);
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
    if (err) {
      fs.readFile(path.join(PUBLIC_DIR, 'index.html'), (e2, d2) => {
        if (e2) { res.writeHead(404); return res.end('Not Found'); }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(d2);
      });
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'x').split(',')[0].trim();
  try {
    const urlPath = (req.url || '/').split('?')[0];
    if (!urlPath.startsWith('/api/')) return serveStatic(req, res);
    if (!rateLimit(ip, urlPath.includes('/chat') || urlPath.includes('generate') ? 4 : 1)) {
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
  server.listen(PORT, () => console.log(`RorLaDream server running at http://localhost:${PORT}`));
}
module.exports = { server };
