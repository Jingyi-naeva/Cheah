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
  email TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS brain_memories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER DEFAULT 0,
  role TEXT NOT NULL,
  text TEXT NOT NULL,
  tokens TEXT DEFAULT '',
  strength REAL DEFAULT 1.0,
  valence REAL DEFAULT 0,
  session_id TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_bmem_uid ON brain_memories(user_id, id DESC);
CREATE TABLE IF NOT EXISTS brain_qa (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER DEFAULT 0,
  pattern TEXT NOT NULL,
  answer TEXT NOT NULL,
  score REAL DEFAULT 8,
  uses INTEGER DEFAULT 0,
  status TEXT DEFAULT 'ok',
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_bqa_uid ON brain_qa(user_id, score DESC);
CREATE TABLE IF NOT EXISTS brain_facts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER DEFAULT 0,
  subject TEXT NOT NULL,
  statement TEXT NOT NULL,
  tokens TEXT DEFAULT '',
  status TEXT DEFAULT 'ok',
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_bfacts_uid ON brain_facts(user_id, id DESC);
CREATE TABLE IF NOT EXISTS brain_assoc (
  user_id INTEGER DEFAULT 0,
  a TEXT NOT NULL,
  b TEXT NOT NULL,
  w REAL DEFAULT 1,
  PRIMARY KEY (user_id, a, b)
);
CREATE TABLE IF NOT EXISTS brain_lex (
  user_id INTEGER DEFAULT 0,
  word TEXT NOT NULL,
  freq INTEGER DEFAULT 1,
  valence REAL DEFAULT 0,
  PRIMARY KEY (user_id, word)
);
CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);
`;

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
  function execute(sql, params = []) {
    const stmts = [
      { type: 'execute', stmt: { sql, args: params.map(toArg) } },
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
    return { changes: r0.response.result.affected_row_count || 0, rows: r0.response.result };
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
    batch(statements) {
      const stmts = statements.map(s => ({ type: 'execute', stmt: { sql: s.sql, args: s.params.map(toArg) } }));
      stmts.push({ type: 'close' });
      const { status, text } = syncFetch(baseUrl + '/v2/pipeline', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: stmts }),
      });
      if (status !== 200) throw new Error('Turso HTTP ' + status + ': ' + String(text).slice(0, 200));
      const data = JSON.parse(text);
      for (const r of (data.results || [])) {
        if (r.type !== 'ok') throw new Error('Turso batch: ' + JSON.stringify(r).slice(0, 200));
      }
      return data.results || [];
    },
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
      try {
        const { status: s2, text: t2 } = syncFetch(baseUrl + '/v2/pipeline', {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
          body: JSON.stringify({ requests: [{ type: 'execute', stmt: { sql: "ALTER TABLE users ADD COLUMN email TEXT DEFAULT '';" } }, { type: 'close' }] }),
        });
        if (s2 !== 200) throw new Error('HTTP ' + s2);
        const d2 = JSON.parse(t2);
        const rr = d2.results && d2.results[0];
        if (rr && rr.type !== 'ok' && !/duplicate|already exists/i.test(JSON.stringify(rr))) throw new Error(JSON.stringify(rr).slice(0, 120));
      } catch (e) { /* 老库已有 email 列时忽略 */ }
    },
  };
}

function makeLocalDriver() {
  const { DatabaseSync } = require('node:sqlite');
  const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(path.join(DATA_DIR, 'mind.db'));
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(SCHEMA);
  try { db.prepare("ALTER TABLE users ADD COLUMN email TEXT DEFAULT ''").run(); } catch (e) {}
  return {
    all: (sql, ...p) => db.prepare(sql).all(...p),
    get: (sql, ...p) => db.prepare(sql).get(...p),
    run: (sql, ...p) => db.prepare(sql).run(...p),
    batch: (statements) => { for (const s of statements) db.prepare(s.sql).run(...s.params); return []; },
  };
}

const TURSO_HTTP_URL = TURSO_URL.replace(/^libsql:\/\//i, 'https://').replace(/^http:\/\//i, 'https://');
let driver;
let PERSIST = 'local';
if (TURSO_URL && TURSO_TOKEN) {
  driver = makeSyncHttpDriver(TURSO_HTTP_URL, TURSO_TOKEN);
  let initErr = null;
  for (let i = 0; i < 4; i++) {
    try { driver.init(); initErr = null; break; }
    catch (e) {
      initErr = e;
      console.error('[store] Turso init 第' + (i + 1) + '次失败:', e.message);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 3000 * (i + 1));
    }
  }
  if (initErr) {
    console.error('[store] Turso 连接失败，回退到本地 SQLite:', initErr.message);
    driver = makeLocalDriver();
  } else {
    PERSIST = 'turso';
    console.log('[store] 使用 Turso 云端持久化数据库');
  }
} else {
  driver = makeLocalDriver();
  console.log('[store] 使用本地 SQLite（托管平台重启会丢数据；配置 TURSO_DATABASE_URL + TURSO_AUTH_TOKEN 获得持久化）');
}

module.exports = {
  get persist() { return PERSIST; },
  get: (sql, ...p) => driver.get(sql, ...p),
  all: (sql, ...p) => driver.all(sql, ...p),
  run: (sql, ...p) => driver.run(sql, ...p),
  batch: (statements) => driver.batch(statements),
};
