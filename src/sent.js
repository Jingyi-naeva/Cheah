'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

let zhMap = null;
let enMap = null;

function load(file) {
  const map = new Map();
  const rows = zlib.gunzipSync(fs.readFileSync(file)).toString('utf8').split('\n');
  for (const row of rows) {
    const i = row.indexOf('\t');
    if (i <= 0) continue;
    const sents = row.slice(i + 1).split('\u0001').filter(Boolean);
    if (sents.length) map.set(row.slice(0, i), sents);
  }
  return map;
}

function loadZh() {
  if (!zhMap) {
    zhMap = load(path.join(__dirname, '..', 'data', 'sent-zh.txt.gz'));
    console.log('[sent] 中文例句库已加载:', zhMap.size, '词');
  }
  return zhMap;
}

function loadEn() {
  if (!enMap) {
    enMap = load(path.join(__dirname, '..', 'data', 'sent-en.txt.gz'));
    console.log('[sent] 英语例句库已加载:', enMap.size, '词');
  }
  return enMap;
}

function deinflect(w) {
  const tries = [w];
  if (w.length > 3 && w.endsWith('ies')) tries.push(w.slice(0, -3) + 'y');
  if (w.length > 3 && w.endsWith('es')) tries.push(w.slice(0, -2));
  if (w.length > 2 && w.endsWith('s')) tries.push(w.slice(0, -1));
  if (w.length > 4 && w.endsWith('ed')) tries.push(w.slice(0, -2), w.slice(0, -1));
  if (w.length > 4 && w.endsWith('ing')) tries.push(w.slice(0, -3), w.slice(0, -3) + 'e');
  if (w.length > 4 && w.endsWith('ly')) tries.push(w.slice(0, -2));
  return tries;
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function example(word) {
  if (!word) return null;
  const w = String(word).trim();
  if (!w) return null;
  if (/[\u4e00-\u9fff]/.test(w)) {
    const arr = loadZh().get(w);
    return arr ? pick(arr) : null;
  }
  const lower = w.toLowerCase();
  const cands = [lower, ...deinflect(lower)];
  if (lower.includes(' ')) {
    for (const part of lower.split(/\s+/).sort((a, b) => b.length - a.length)) {
      cands.push(part, ...deinflect(part));
    }
  }
  for (const c of cands) {
    const arr = loadEn().get(c);
    if (arr) return pick(arr);
  }
  return null;
}

function size() { return loadZh().size + loadEn().size; }

module.exports = { example, size };
