'use strict';
const crypto = require('crypto');
const store = require('./store');

const TOKEN_DAYS = 365;

function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), salt, 32).toString('hex');
}

function validUsername(u) {
  return typeof u === 'string' && /^[a-zA-Z0-9_\u4e00-\u9fff]{2,20}$/.test(u);
}
function validPassword(p) {
  return typeof p === 'string' && p.length >= 6 && p.length <= 72;
}

function cleanUsername(u) {
  return String(u || '').trim().replace(/[\u200b-\u200d\ufeff]/g, '').replace(/\s+/g, '');
}

function register(username, password) {
  username = cleanUsername(username);
  if (!validUsername(username)) return { error: '用户名需 2-20 位（字母/数字/下划线/中文）' };
  if (!validPassword(password)) return { error: '密码至少 6 位' };
  const exists = store.get('SELECT id FROM users WHERE lower(username) = lower(?)', username);
  if (exists) return { error: '用户名已被占用（不区分大小写）' };
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(password, salt);
  store.run('INSERT INTO users (username, pass_hash, salt) VALUES (?, ?, ?)', username, hash, salt);
  const user = store.get('SELECT id, username FROM users WHERE username = ?', username);
  const token = newSession(user.id);
  return { user, token };
}

function login(username, password) {
  username = cleanUsername(username);
  let user = store.get('SELECT id, username, pass_hash, salt FROM users WHERE lower(username) = lower(?)', username);
  if (!user) {
    user = store.get('SELECT id, username, pass_hash, salt FROM users WHERE username = ?', username);
  }
  if (!user) return { error: '用户名或密码不对' };
  const hash = hashPassword(password, user.salt);
  const ok = hash.length === user.pass_hash.length &&
    crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(user.pass_hash));
  if (!ok) return { error: '用户名或密码不对' };
  const token = newSession(user.id);
  return { user: { id: user.id, username: user.username }, token };
}

function newSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + TOKEN_DAYS * 86400000).toISOString().slice(0, 19).replace('T', ' ');
  store.run('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)', token, userId, expires);
  return token;
}

function authUid(req) {
  const header = req.headers['authorization'] || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return 0;
  const row = store.get('SELECT user_id, expires_at FROM sessions WHERE token = ?', token);
  if (!row) return 0;
  if (row.expires_at < new Date().toISOString().slice(0, 19).replace('T', ' ')) {
    store.run('DELETE FROM sessions WHERE token = ?', token);
    return 0;
  }
  return row.user_id;
}

function logout(req) {
  const header = req.headers['authorization'] || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (token) store.run('DELETE FROM sessions WHERE token = ?', token);
  return true;
}

module.exports = { register, login, logout, authUid };
