'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const wordsetSrc = process.argv[2];
const websterSrc = process.argv[3];
const out = path.join(__dirname, '..', 'data', 'edict.txt.gz');
fs.mkdirSync(path.dirname(out), { recursive: true });

const rows = [];
const seen = new Set();
const push = (word, def) => {
  const w = word.trim().toLowerCase();
  const d = def.replace(/\s+/g, ' ').trim().slice(0, 240);
  if (!w || !d || seen.has(w)) return;
  seen.add(w);
  rows.push(w + '\t' + d);
};

for (const line of fs.readFileSync(wordsetSrc, 'utf8').split('\n')) {
  const i = line.indexOf('\t');
  if (i <= 0) continue;
  push(line.slice(0, i), line.slice(i + 1));
}

if (websterSrc && fs.existsSync(websterSrc)) {
  const webster = JSON.parse(fs.readFileSync(websterSrc, 'utf8'));
  for (const [word, def] of Object.entries(webster)) {
    push(word.toLowerCase(), String(def || ''));
  }
}

const buf = zlib.gzipSync(Buffer.from(rows.join('\n'), 'utf8'), { level: 9 });
fs.writeFileSync(out, buf);
console.log('entries:', rows.length, 'size:', (buf.length / 1024 / 1024).toFixed(2) + 'MB');
