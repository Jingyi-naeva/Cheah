'use strict';
const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, 'rorladream.db'));
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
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
`);

const q = {
  get: (sql, ...p) => db.prepare(sql).get(...p),
  all: (sql, ...p) => db.prepare(sql).all(...p),
  run: (sql, ...p) => db.prepare(sql).run(...p),
};

function touchStory(id) {
  q.run(`UPDATE stories SET updated_at = datetime('now'), turn_count = turn_count + 1 WHERE id = ?`, id);
}

module.exports = { db, q, touchStory };
