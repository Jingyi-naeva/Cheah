'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

let dict = null;
let enDict = null;

function loadRows(file, fn) {
  const rows = zlib.gunzipSync(fs.readFileSync(file)).toString('utf8').split('\n');
  const map = new Map();
  for (const row of rows) fn(map, row.split('\t'));
  return map;
}

function load() {
  if (dict) return dict;
  dict = loadRows(path.join(__dirname, '..', 'data', 'dict.txt.gz'), (map, parts) => {
    if (parts.length === 3) map.set(parts[0], { p: parts[1], d: parts[2] });
  });
  console.log('[dict] 中文词典已加载:', dict.size, '条');
  return dict;
}

function loadEn() {
  if (enDict) return enDict;
  enDict = loadRows(path.join(__dirname, '..', 'data', 'edict.txt.gz'), (map, parts) => {
    if (parts.length === 2) map.set(parts[0], { p: '', d: parts[1] });
  });
  console.log('[dict] 英语词典已加载:', enDict.size, '条');
  return enDict;
}

const EN_STOP = new Set('a an the of to in on at for with about and or but is are was were be been am do does did mean means meaning what which who how why define definition please tell me you it that this'.split(' '));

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

function lookup(word) {
  if (!word) return null;
  const w = String(word).trim();
  if (!w) return null;
  const m = load();
  const zh = m.get(w) || m.get(w.toLowerCase());
  if (zh) return { word: w, ...zh };
  const en = loadEn().get(w.toLowerCase());
  return en ? { word: w.toLowerCase(), ...en } : null;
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

function explainEn(text) {
  const words = String(text || '').toLowerCase().match(/[a-z][a-z'-]{1,20}/g) || [];
  const m = loadEn();
  for (const raw of words) {
    if (EN_STOP.has(raw)) continue;
    for (const cand of deinflect(raw)) {
      const hit = m.get(cand);
      if (hit) return { word: raw, ...hit };
    }
  }
  return null;
}

function explain(rawText) {
  for (const run of cjkRuns(rawText)) {
    const exact = lookup(run);
    if (exact) return { word: run, ...exact };
    const partial = lookupRun(run);
    if (partial) return partial;
  }
  return explainEn(rawText);
}

function decompose(run) {
  const m = load();
  const parts = [];
  let i = 0;
  while (i < run.length) {
    let matched = 0;
    for (let len = Math.min(run.length - i, 8); len >= 2; len--) {
      if (m.has(run.slice(i, i + len))) { matched = len; break; }
    }
    if (matched) {
      parts.push({ word: run.slice(i, i + matched), ...m.get(run.slice(i, i + matched)) });
      i += matched;
    } else {
      const ch = run[i];
      parts.push(m.has(ch) ? { word: ch, ...m.get(ch) } : { word: ch });
      i += 1;
    }
  }
  return parts;
}

function size() { return (dict ? dict.size : 0) + (enDict ? enDict.size : 0); }

function segment(run) {
  const m = load();
  const out = [];
  const buf = [];
  const flush = () => {
    for (let j = 0; j + 1 < buf.length; j++) out.push(buf[j] + buf[j + 1]);
    if (buf.length === 1) out.push(buf[0]);
    buf.length = 0;
  };
  let i = 0;
  while (i < run.length) {
    let matched = 0;
    for (let len = Math.min(run.length - i, 8); len >= 2; len--) {
      if (m.has(run.slice(i, i + len))) { matched = len; break; }
    }
    if (matched) { flush(); out.push(run.slice(i, i + matched)); i += matched; }
    else { buf.push(run[i]); i += 1; }
  }
  flush();
  return out;
}

let enKeys = null;
function randomEnWord(minLen = 3, maxLen = 9) {
  const m = loadEn();
  if (!m.size) return null;
  if (!enKeys) enKeys = Array.from(m.keys());
  for (let i = 0; i < 120; i++) {
    const w = enKeys[Math.floor(Math.random() * enKeys.length)];
    if (w.length < minLen || w.length > maxLen) continue;
    if (!/^[a-z]+$/.test(w)) continue;
    const d = m.get(w).d;
    if (!d || d.length < 8) continue;
    return { word: w, def: d };
  }
  return null;
}

function words() {
  const out = [];
  for (const k of load().keys()) out.push(k);
  for (const k of loadEn().keys()) out.push(k);
  return out;
}

module.exports = { lookup, lookupRun, explain, decompose, size, segment, randomEnWord, words };
