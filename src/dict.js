'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

let dict = null;

function load() {
  if (dict) return dict;
  const file = path.join(__dirname, '..', 'data', 'dict.txt.gz');
  const rows = zlib.gunzipSync(fs.readFileSync(file)).toString('utf8').split('\n');
  const map = new Map();
  for (const row of rows) {
    const parts = row.split('\t');
    if (parts.length === 3) map.set(parts[0], { p: parts[1], d: parts[2] });
  }
  dict = map;
  console.log('[dict] 词典已加载:', map.size, '条');
  return dict;
}

function lookup(word) {
  if (!word) return null;
  const m = load();
  return m.get(word) || null;
}

function lookupRun(run) {
  if (!run) return null;
  const m = load();
  for (let len = Math.min(run.length, 8); len >= 2; len--) {
    for (let i = 0; i + len <= run.length; i++) {
      const hit = m.get(run.slice(i, i + len));
      if (hit) return { word: run.slice(i, i + len), ...hit };
    }
  }
  return null;
}

function cjkRuns(text) {
  const s = String(text || '');
  return s.match(/[\u4e00-\u9fff\u3400-\u4dbf]{1,12}/g) || [];
}

function explain(rawText) {
  for (const run of cjkRuns(rawText)) {
    const exact = lookup(run);
    if (exact) return { word: run, ...exact };
    const partial = lookupRun(run);
    if (partial) return partial;
  }
  return null;
}

function size() { return dict ? dict.size : 0; }

module.exports = { lookup, lookupRun, explain, size };
