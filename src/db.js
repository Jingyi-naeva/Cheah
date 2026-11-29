'use strict';
const path = require('path');
const fs = require('fs');
const { Worker } = require('worker_threads');

const TURSO_URL = (process.env.TURSO_DATABASE_URL || '').trim().replace(/\/+$/, '');
const TURSO_TOKEN = process.env.TURSO_AUTH_TOKEN || '';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  pass_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  prefs TEXT DEFAULT '{}',
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS revoked_tokens (
  token TEXT PRIMARY KEY,
  revoked_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS stories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  theme TEXT DEFAULT '',
  instructions TEXT DEFAULT '',
  era TEXT DEFAULT 'modern',
  country TEXT DEFAULT '',
  mode TEXT DEFAULT 'both',
  nsfw INTEGER DEFAULT 0,
  mature_confirmed INTEGER DEFAULT 0,
  pacing INTEGER DEFAULT 2,
  encounter_rate INTEGER DEFAULT 25,
  max_ai_per_round INTEGER DEFAULT 3,
  auto_speak INTEGER DEFAULT 1,
  language TEXT DEFAULT 'zh',
  world_state TEXT DEFAULT '{}',
  current_scene TEXT DEFAULT '',
  current_location TEXT DEFAULT '',
  world_time TEXT DEFAULT '',
  turn_count INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS characters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  avatar TEXT DEFAULT '🎭',
  color TEXT DEFAULT '#4f8cff',
  role TEXT DEFAULT 'supporting',
  is_npc INTEGER DEFAULT 0,
  archetype TEXT DEFAULT '',
  persona TEXT DEFAULT '{}',
  mood TEXT DEFAULT '平静',
  mood_score INTEGER DEFAULT 60,
  energy INTEGER DEFAULT 100,
  health INTEGER DEFAULT 100,
  hunger INTEGER DEFAULT 0,
  luck TEXT DEFAULT '平常',
  location TEXT DEFAULT '',
  status TEXT DEFAULT 'active',
  status_note TEXT DEFAULT '',
  last_active_turn INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS character_relationships (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  a_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  b_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  trust INTEGER DEFAULT 50,
  affection INTEGER DEFAULT 20,
  label TEXT DEFAULT '认识',
  history TEXT DEFAULT '',
  updated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(a_id, b_id)
);
CREATE TABLE IF NOT EXISTS scenes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  title TEXT DEFAULT '',
  description TEXT DEFAULT '',
  location TEXT DEFAULT '',
  time TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  scene_id INTEGER,
  sender_type TEXT NOT NULL,
  sender_id INTEGER,
  sender_name TEXT DEFAULT '',
  msg_type TEXT DEFAULT 'dialogue',
  content TEXT NOT NULL,
  image_url TEXT DEFAULT '',
  turn INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_messages_story ON messages(story_id, id);
CREATE TABLE IF NOT EXISTS memories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  char_id INTEGER,
  kind TEXT NOT NULL,
  content TEXT NOT NULL,
  event_ref TEXT DEFAULT '',
  importance INTEGER DEFAULT 5,
  confidence TEXT DEFAULT 'confirmed',
  visibility TEXT DEFAULT 'public',
  known_by TEXT DEFAULT '',
  resolved INTEGER DEFAULT 0,
  turn INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_memories_story ON memories(story_id, char_id);
CREATE TABLE IF NOT EXISTS world_states (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  value TEXT DEFAULT '',
  updated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(story_id, key)
);
CREATE TABLE IF NOT EXISTS timeline_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  turn INTEGER DEFAULT 0,
  world_time TEXT DEFAULT '',
  location TEXT DEFAULT '',
  description TEXT NOT NULL,
  cause TEXT DEFAULT '',
  participants TEXT DEFAULT '',
  importance INTEGER DEFAULT 5,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS quests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  detail TEXT DEFAULT '',
  owner_id INTEGER,
  status TEXT DEFAULT 'open',
  created_turn INTEGER DEFAULT 0,
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  detail TEXT DEFAULT '',
  holder_id INTEGER,
  location TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS reference_assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  kind TEXT DEFAULT 'generated',
  url TEXT DEFAULT '',
  caption TEXT DEFAULT '',
  source TEXT DEFAULT '',
  license TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS chapters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  idx INTEGER DEFAULT 1,
  title TEXT DEFAULT '',
  content TEXT DEFAULT '',
  status TEXT DEFAULT 'draft',
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS summaries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  kind TEXT DEFAULT 'plot',
  turn INTEGER DEFAULT 0,
  content TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS bots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  avatar TEXT DEFAULT '🤖',
  persona TEXT DEFAULT '',
  tone TEXT DEFAULT '',
  greeting TEXT DEFAULT '',
  knowledge TEXT DEFAULT '',
  language TEXT DEFAULT 'zh',
  temperature REAL DEFAULT 0.9,
  auto_learn INTEGER DEFAULT 1,
  brain_version INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS bot_training (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bot_id INTEGER NOT NULL REFERENCES bots(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  input TEXT DEFAULT '',
  output TEXT NOT NULL,
  weight INTEGER DEFAULT 5,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_bot_training ON bot_training(bot_id, kind);
CREATE TABLE IF NOT EXISTS bot_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bot_id INTEGER NOT NULL REFERENCES bots(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_bot_messages ON bot_messages(bot_id, id);
`;

/* ============ Turso HTTP 同步驱动（worker + Atomics 实现同步请求） ============ */

function makeSyncHttpDriver(baseUrl, token) {
  const SAB = new SharedArrayBuffer(4 * 1024 * 1024);
  const flag = new Int32Array(SAB, 0, 1);
  const jobIdView = new Int32Array(SAB, 4, 1);
  const lenView = new Uint32Array(SAB, 8, 1);
  const bytes = new Uint8Array(SAB, 12);
  let counter = 0;

  const workerSrc = `
    const { workerData, parentPort } = require('worker_threads');
    const flag = new Int32Array(workerData, 0, 1);
    const jobIdView = new Int32Array(workerData, 4, 1);
    const lenView = new Uint32Array(workerData, 8, 1);
    const bytes = new Uint8Array(workerData, 12);
    parentPort.on('message', async (job) => {
      let out;
      try {
        const res = await fetch(job.url, job.opts);
        const text = await res.text();
        out = JSON.stringify({ status: res.status, text: text.slice(0, 3 * 1024 * 1024) });
      } catch (e) {
        out = JSON.stringify({ status: 0, text: 'ERR: ' + (e.message || String(e)) });
      }
      const enc = new TextEncoder().encode(out);
      bytes.set(enc.length <= bytes.length ? enc : enc.slice(0, bytes.length));
      lenView[0] = Math.min(enc.length, bytes.length);
      jobIdView[0] = job.jobId;
      Atomics.store(flag, 0, 1);
      Atomics.notify(flag, 0);
    });
  `;
  const worker = new Worker(workerSrc, { eval: true, workerData: SAB });

  function syncFetch(url, opts, timeoutMs = 60000) {
    const jobId = ++counter;
    Atomics.store(flag, 0, 0);
    lenView[0] = 0;
    worker.postMessage({ url, opts, jobId });
    for (;;) {
      const r = Atomics.wait(flag, 0, 0, timeoutMs);
      if (r === 'timed-out') {
        if (Atomics.load(flag, 0) === 1 && Atomics.load(jobIdView, 0) === jobId) break;
        throw new Error('数据库请求超时');
      }
      if (r === 'not-equal') { Atomics.store(flag, 0, 0); continue; }
      if (Atomics.load(jobIdView, 0) === jobId) break;
      Atomics.store(flag, 0, 0);
    }
    const out = JSON.parse(new TextDecoder().decode(bytes.subarray(0, lenView[0])));
    return { status: out.status, text: out.text };
  }

  function execute(sql, params = []) {
    const stmts = [
      { type: 'execute', stmt: { sql, args: params.map(toArg) } },
      { type: 'execute', stmt: { sql: 'SELECT last_insert_rowid() AS last_id, changes() AS nchanges', args: [] } },
      { type: 'close' },
    ];
    const { status, text } = syncFetch(baseUrl + '/v2/pipeline', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ requests: stmts }),
    });
    if (status !== 200) throw new Error('Turso HTTP ' + status + ': ' + String(text).slice(0, 200));
    const data = JSON.parse(text);
    const r0 = data.results && data.results[0];
    if (!r0 || r0.type !== 'ok') throw new Error('Turso: ' + JSON.stringify(r0 || data).slice(0, 200));
    const result = r0.response.result;
    const r1 = data.results[1];
    let lastId = 0, changes = result.affected_row_count || 0;
    if (r1 && r1.type === 'ok') {
      const row = rowToObj(r1.response.result);
      if (row) { lastId = Number(row.last_id) || 0; if (changes === 0) changes = Number(row.nchanges) || 0; }
    }
    return { changes, lastInsertRowid: lastId, rows: result };
  }

  function toArg(v) {
    if (v === null || v === undefined) return { type: 'null', value: null };
    if (typeof v === 'number') return Number.isInteger(v) ? { type: 'integer', value: String(v) } : { type: 'float', value: v };
    if (typeof v === 'boolean') return { type: 'integer', value: v ? '1' : '0' };
    return { type: 'text', value: String(v) };
  }
  function fromVal(v) {
    if (!v || v.type === 'null') return null;
    if (v.type === 'integer') return Number(v.value);
    if (v.type === 'real') return Number(v.value);
    if (v.type === 'blob' && v.base64) return Buffer.from(v.base64, 'base64');
    return v.value;
  }
  function rowToObj(result) {
    if (!result || !result.rows || !result.rows.length) return null;
    const names = result.cols.map(c => c.name);
    const obj = {};
    names.forEach((n, i) => obj[n] = fromVal(result.rows[0][i]));
    return obj;
  }
  function rowsToObjs(result) {
    if (!result || !result.rows) return [];
    const names = result.cols.map(c => c.name);
    return result.rows.map(r => { const o = {}; names.forEach((n, i) => o[n] = fromVal(r[i])); return o; });
  }

  return {
    all(sql, ...p) { return rowsToObjs(execute(sql, p).rows); },
    get(sql, ...p) { return rowToObj(execute(sql, p).rows); },
    run(sql, ...p) { return execute(sql, p); },
    init() {
      for (const stmt of SCHEMA.split(';').map(s => s.trim()).filter(Boolean)) {
        const { status, text } = syncFetch(baseUrl + '/v2/pipeline', {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
          body: JSON.stringify({ requests: [{ type: 'execute', stmt: { sql: stmt + ';' } }, { type: 'close' }] }),
        });
        if (status !== 200) throw new Error('Turso init HTTP ' + status + ': ' + String(text).slice(0, 200));
        const data = JSON.parse(text);
        const r0 = data.results && data.results[0];
        if (!r0 || r0.type !== 'ok') throw new Error('Turso init: ' + JSON.stringify(r0).slice(0, 200));
      }
    },
  };
}

/* ============ 本地 SQLite 驱动 ============ */

function makeLocalDriver() {
  const { DatabaseSync } = require('node:sqlite');
  const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(path.join(DATA_DIR, 'rorladream.db'));
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  return {
    all: (sql, ...p) => db.prepare(sql).all(...p),
    get: (sql, ...p) => db.prepare(sql).get(...p),
    run: (sql, ...p) => db.prepare(sql).run(...p),
  };
}

/* ============ 选择驱动 ============ */

const TURSO_HTTP_URL = TURSO_URL.replace(/^libsql:\/\//i, 'https://').replace(/^http:\/\//i, 'https://');
let driver;
if (TURSO_URL && TURSO_TOKEN) {
  driver = makeSyncHttpDriver(TURSO_HTTP_URL, TURSO_TOKEN);
  let initErr = null;
  for (let i = 0; i < 4; i++) {
    try { driver.init(); initErr = null; break; }
    catch (e) {
      initErr = e;
      console.error('[db] Turso init 第' + (i + 1) + '次失败:', e.message);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 3000 * (i + 1));
    }
  }
  if (initErr) {
    console.error('[db] Turso 连接失败，回退到本地 SQLite:', initErr.message);
    driver = makeLocalDriver();
  } else {
    console.log('[db] 使用 Turso 云端持久化数据库:', TURSO_URL.replace(/^https:\/\/[^.]+/, 'https://***'));
  }
} else {
  driver = makeLocalDriver();
  console.log('[db] 使用本地 SQLite（注意：托管平台重启会丢数据；配置 TURSO_DATABASE_URL + TURSO_AUTH_TOKEN 获得持久化）');
}

const q = {
  get: (sql, ...p) => driver.get(sql, ...p),
  all: (sql, ...p) => driver.all(sql, ...p),
  run: (sql, ...p) => driver.run(sql, ...p),
};

function touchStory(id) {
  q.run(`UPDATE stories SET updated_at = datetime('now'), turn_count = turn_count + 1 WHERE id = ?`, id);
}
function touchBot(id) {
  q.run(`UPDATE bots SET updated_at = datetime('now') WHERE id = ?`, id);
}

module.exports = { db: null, q, touchStory, touchBot };
