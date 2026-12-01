'use strict';
const crypto = require('crypto');
const store = require('./store');

const TOKEN_DAYS = 365;
const SCRYPT_V2 = { N: 1 << 15, r: 8, p: 1, maxmem: 96 * 1024 * 1024 };
const RESERVED_NAMES = new Set([
  'admin', 'administrator', 'rorla', 'root', 'system', 'moderator', 'mod',
  'official', 'support', 'staff', 'owner', 'server', 'ai', 'bot',
  '官方', '管理员', '系统', '客服', 'rorla官方',
]);
const WEAK_PASSWORDS = new Set([
  '123456', '1234567', '12345678', '123456789', '1234567890', '12345',
  'password', 'password1', 'password123', 'qwerty', 'qwerty123', 'abc123',
  '111111', '11111111', '123123', '000000', '666666', '888888', '654321',
  'iloveyou', 'admin', 'admin123', 'letmein', 'welcome', 'monkey',
  'dragon', 'sunshine', 'princess', 'football', 'baseball', 'master',
]);
const FAIL_WINDOW_MS = 15 * 60 * 1000;
const FAIL_MAX_USER = 8;
const FAIL_MAX_IP = 20;
const LOCK_MS = 15 * 60 * 1000;

function hashPassword(password, salt) {
  if (salt.startsWith('v2:')) {
    return crypto.scryptSync(String(password), salt.slice(3), 32, SCRYPT_V2).toString('hex');
  }
  return crypto.scryptSync(String(password), salt, 32).toString('hex');
}

function cleanUsername(u) {
  return String(u || '').normalize('NFC').trim()
    .replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g, '')
    .replace(/\s+/g, '');
}

function validUsername(u) {
  return typeof u === 'string' && /^[\p{L}\p{N}_]{2,20}$/u.test(u);
}
function reservedUsername(u) {
  return RESERVED_NAMES.has(u.toLowerCase());
}
function validPassword(p) {
  return typeof p === 'string' && p.length >= 6 && p.length <= 72;
}

const failCounts = new Map();
function failKey(kind, id) { return kind + '|' + id; }
function recordFail(kind, id) {
  const key = failKey(kind, id);
  const now = Date.now();
  const list = (failCounts.get(key) || []).filter(t => now - t < FAIL_WINDOW_MS);
  list.push(now);
  failCounts.set(key, list);
  if (failCounts.size > 5000) {
    for (const [k, v] of failCounts) {
      if (!v.some(t => now - t < FAIL_WINDOW_MS)) failCounts.delete(k);
    }
  }
  return list.length;
}
function clearFails(kind, id) { failCounts.delete(failKey(kind, id)); }
function isLocked(kind, id) {
  const list = failCounts.get(failKey(kind, id)) || [];
  if (list.length < (kind === 'user' ? FAIL_MAX_USER : FAIL_MAX_IP)) return false;
  const last = list[list.length - 1];
  return Date.now() - last < LOCK_MS;
}
function lockRemainingMin(kind, id) {
  const list = failCounts.get(failKey(kind, id)) || [];
  if (!list.length) return 0;
  const left = LOCK_MS - (Date.now() - list[list.length - 1]);
  return left > 0 ? Math.max(1, Math.ceil(left / 60000)) : 0;
}

function dummyHash() {
  crypto.scryptSync('dummy-password-for-timing', crypto.randomBytes(16), 32, SCRYPT_V2);
}

function nowStr() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

function register(username, password, ip) {
  username = cleanUsername(username);
  password = String(password || '').trim();
  if (!validUsername(username)) return { error: '用户名需 2-20 位（任何语言的字母/数字/下划线）' };
  if (reservedUsername(username)) return { error: '这个用户名是保留名称，请换一个' };
  if (!validPassword(password)) return { error: '密码至少 6 位' };
  if (WEAK_PASSWORDS.has(String(password).toLowerCase())) return { error: '密码太常见，容易被猜到，请换一个更安全的' };
  if (ip && isLocked('ip', ip)) return { error: '尝试太多次，请 ' + Math.max(1, lockRemainingMin('ip', ip)) + ' 分钟后再试' };
  const exists = store.get('SELECT id FROM users WHERE lower(username) = lower(?)', username);
  if (exists) return { error: '用户名已被占用（不区分大小写）' };
  const salt = 'v2:' + crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(password, salt);
  try {
    store.run('INSERT INTO users (username, pass_hash, salt) VALUES (?, ?, ?)', username, hash, salt);
  } catch (e) {
    return { error: '用户名已被占用（不区分大小写）' };
  }
  const user = store.get('SELECT id, username FROM users WHERE username = ?', username);
  const token = newSession(user.id);
  return { user, token };
}

function login(username, password, ip) {
  username = cleanUsername(username);
  password = String(password || '').trim();
  const uKey = username.toLowerCase();
  if (uKey && isLocked('user', uKey)) return { error: '错误尝试太多次，账号暂时锁定，请 ' + lockRemainingMin('user', uKey) + ' 分钟后再试' };
  if (ip && isLocked('ip', ip)) return { error: '尝试太多次，请 ' + Math.max(1, lockRemainingMin('ip', ip)) + ' 分钟后再试' };
  let user = store.get('SELECT id, username, pass_hash, salt FROM users WHERE lower(username) = lower(?)', username);
  if (!user) {
    user = store.get('SELECT id, username, pass_hash, salt FROM users WHERE username = ?', username);
  }
  if (!user) {
    dummyHash();
    if (uKey) recordFail('user', uKey);
    if (ip) recordFail('ip', ip);
    return { error: '用户名或密码不对' };
  }
  const hash = hashPassword(password, user.salt);
  const ok = hash.length === user.pass_hash.length &&
    crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(user.pass_hash));
  if (!ok) {
    const n = recordFail('user', uKey);
    if (ip) recordFail('ip', ip);
    if (n >= FAIL_MAX_USER) {
      return { error: '错误尝试太多次，账号暂时锁定，请 ' + lockRemainingMin('user', uKey) + ' 分钟后再试' };
    }
    return { error: '用户名或密码不对' };
  }
  clearFails('user', uKey);
  const token = newSession(user.id);
  return { user: { id: user.id, username: user.username }, token };
}

function changePassword(req, currentPassword, newPassword) {
  const uid = authUid(req);
  if (!uid) return { error: '请先登录后再修改密码' };
  const user = store.get('SELECT id, pass_hash, salt FROM users WHERE id = ?', uid);
  if (!user) return { error: '用户不存在' };
  const cur = String(currentPassword || '').trim();
  const curHash = hashPassword(cur, user.salt);
  const okCur = curHash.length === user.pass_hash.length &&
    crypto.timingSafeEqual(Buffer.from(curHash), Buffer.from(user.pass_hash));
  if (!okCur) return { error: '当前密码不对' };
  const np = String(newPassword || '').trim();
  if (!validPassword(np)) return { error: '新密码至少 6 位，最多 72 位' };
  if (WEAK_PASSWORDS.has(np.toLowerCase())) return { error: '新密码太常见，容易被猜到，请换一个更安全的' };
  if (np === cur) return { error: '新密码不能和当前密码一样' };
  const salt = 'v2:' + crypto.randomBytes(16).toString('hex');
  const h = hashPassword(np, salt);
  store.run('UPDATE users SET pass_hash = ?, salt = ? WHERE id = ?', h, salt, uid);
  const curTok = tokenHash(tokenFromReq(req));
  try { store.run('DELETE FROM sessions WHERE user_id = ? AND token != ?', uid, curTok); } catch (e) {}
  return { ok: true, username: (store.get('SELECT username FROM users WHERE id = ?', uid) || {}).username };
}

function newSession(userId) {
  try { store.run('DELETE FROM sessions WHERE expires_at < ?', nowStr()); } catch (e) {}
  const token = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + TOKEN_DAYS * 86400000).toISOString().slice(0, 19).replace('T', ' ');
  store.run('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)', tokenHash(token), userId, expires);
  try { store.run('DELETE FROM sessions WHERE user_id = ? AND token NOT IN (SELECT token FROM sessions WHERE user_id = ? ORDER BY rowid DESC LIMIT 19)', userId, userId); } catch (e) {}
  return token;
}

function tokenHash(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function tokenFromReq(req) {
  const header = req.headers['authorization'] || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  return /^[0-9a-f]{64}$/.test(token) ? token : '';
}

function authUid(req) {
  const token = tokenFromReq(req);
  if (!token) return 0;
  const now = nowStr();
  let row = store.get('SELECT user_id, expires_at FROM sessions WHERE token = ?', tokenHash(token));
  if (!row) {
    row = store.get('SELECT user_id, expires_at FROM sessions WHERE token = ?', token);
    if (row) {
      try { store.run('UPDATE sessions SET token = ? WHERE token = ?', tokenHash(token), token); } catch (e) {}
    }
  }
  if (!row) return 0;
  if (row.expires_at < now) {
    store.run('DELETE FROM sessions WHERE token = ?', tokenHash(token));
    return 0;
  }
  return row.user_id;
}

function logout(req) {
  const token = tokenFromReq(req);
  if (token) {
    store.run('DELETE FROM sessions WHERE token = ?', tokenHash(token));
    store.run('DELETE FROM sessions WHERE token = ?', token);
  }
  return true;
}

module.exports = { register, login, logout, authUid, changePassword };
