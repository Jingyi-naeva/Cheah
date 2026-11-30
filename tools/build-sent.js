'use strict';
// Build example-sentence indexes from Tatoeba sentence dumps (CC-BY, see data/SENT-LICENSE.md).
// Usage:
//   1) download https://downloads.tatoeba.org/exports/per_language/cmn/cmn_sentences_detailed.tsv.bz2
//      and .../eng/eng_sentences_detailed.tsv.bz2
//   2) decompress: python3 -c "import bz2,shutil; ..." (or bunzip2)
//   3) node tools/build-sent.js <cmn_sentences_detailed.tsv> <eng_sentences_detailed.tsv>
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ZH_STOP = new Set('一个 我们 你们 他们 她们 它们 自己 什么 这个 那个 就是 可以 因为 所以 但是 如果 一点 一些 没有 不是 还是'.split(' '));
const EN_STOP = new Set('the a an of to in on at for with and or but that this it is are was were be been am do does did have has had not no as by from i you he she we they me my your his her its our their'.split(' '));

const cmnSrc = process.argv[2];
const engSrc = process.argv[3];
const outZh = path.join(__dirname, '..', 'data', 'sent-zh.txt.gz');
const outEn = path.join(__dirname, '..', 'data', 'sent-en.txt.gz');

function loadDict(file, cols) {
  const map = new Map();
  const rows = zlib.gunzipSync(fs.readFileSync(path.join(__dirname, '..', 'data', file))).toString('utf8').split('\n');
  for (const row of rows) {
    const p = row.split('\t');
    if (p.length === cols) map.set(p[0], true);
  }
  return map;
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

class Top {
  constructor(cap) { this.cap = cap; this.items = []; }
  add(s) {
    if (this.items.includes(s)) return;
    if (this.items.length < this.cap) { this.items.push(s); return; }
    let mi = 0;
    for (let i = 1; i < this.items.length; i++) if (this.items[i].length > this.items[mi].length) mi = i;
    if (s.length < this.items[mi].length) this.items[mi] = s;
  }
}

function buildZh() {
  const dict = loadDict('dict.txt.gz', 3);
  const buckets = new Map();
  for (const line of fs.readFileSync(cmnSrc, 'utf8').split('\n')) {
    const cols = line.split('\t');
    if (cols.length < 3) continue;
    const text = cols[2].trim();
    if (!text || text.length < 4 || text.length > 28) continue;
    if (/[a-zA-Z]{3,}/.test(text)) continue;
    const found = new Map();
    for (let i = 0; i < text.length; i++) {
      for (let len = Math.min(8, text.length - i); len >= 2; len--) {
        const w = text.slice(i, i + len);
        if (dict.has(w)) { if (!found.has(w)) found.set(w, len); break; }
      }
    }
    if (!found.size) continue;
    const words = [...found.keys()].filter(w => !ZH_STOP.has(w)).sort((a, b) => found.get(b) - found.get(a)).slice(0, 4);
    for (const w of words) {
      if (!buckets.has(w)) buckets.set(w, new Top(3));
      buckets.get(w).add(text);
    }
  }
  const rows = [];
  for (const [w, top] of buckets) rows.push(w + '\t' + top.items.join('\u0001'));
  return rows;
}

function buildEn() {
  const dict = loadDict('edict.txt.gz', 2);
  const buckets = new Map();
  for (const line of fs.readFileSync(engSrc, 'utf8').split('\n')) {
    const cols = line.split('\t');
    if (cols.length < 3) continue;
    const text = cols[2].trim();
    if (!text || text.length < 8 || text.length > 70) continue;
    if (/[^\u0000-\u00ff]/.test(text)) continue;
    const toks = [...new Set((text.toLowerCase().match(/[a-z']{2,}/g) || []))];
    const words = [];
    for (const tok of toks) {
      for (const c of deinflect(tok)) {
        if (dict.has(c) && !EN_STOP.has(c)) { if (!words.includes(c)) words.push(c); break; }
      }
      if (words.length >= 5) break;
    }
    if (!words.length) continue;
    for (const w of words) {
      if (!buckets.has(w)) buckets.set(w, new Top(3));
      buckets.get(w).add(text);
    }
  }
  const rows = [];
  for (const [w, top] of buckets) rows.push(w + '\t' + top.items.join('\u0001'));
  return rows;
}

function write(file, rows) {
  const buf = zlib.gzipSync(Buffer.from(rows.join('\n'), 'utf8'), { level: 9 });
  fs.writeFileSync(file, buf);
  console.log(path.basename(file), 'entries:', rows.length, 'size:', (buf.length / 1024 / 1024).toFixed(2) + 'MB');
}

write(outZh, buildZh());
if (engSrc) write(outEn, buildEn()); else console.log('eng skipped');
