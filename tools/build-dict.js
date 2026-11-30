'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const src = process.argv[2];
const out = path.join(__dirname, '..', 'data', 'dict.txt.gz');
fs.mkdirSync(path.dirname(out), { recursive: true });

const lines = fs.readFileSync(src, 'utf8').split('\n').filter(l => l && !l.startsWith('#'));
const rows = [];
const seen = new Set();
for (const line of lines) {
  const m = line.match(/^(\S+)\s+(\S+)\s+\[([^\]]+)\]\s+\/(.+)\/\s*$/);
  if (!m) continue;
  const [, trad, simp, pinyin, defs] = m;
  const defStr = defs.split('/').filter(Boolean).join('；');
  if (!seen.has(simp)) {
    seen.add(simp);
    rows.push([simp, pinyin, defStr].join('\t'));
  }
  if (trad !== simp && !seen.has(trad)) {
    seen.add(trad);
    rows.push([trad, pinyin, defStr].join('\t'));
  }
}
const buf = zlib.gzipSync(Buffer.from(rows.join('\n'), 'utf8'), { level: 9 });
fs.writeFileSync(out, buf);
console.log('entries:', rows.length, 'size:', (buf.length / 1024 / 1024).toFixed(2) + 'MB');
