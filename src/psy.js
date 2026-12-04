'use strict';
/* ============ 第71阶段：心理学·MBTI百科·人格学·性格学·人性学·科学 自习课程库 ============
   结构与 src/math.js 相同：卡片(知识点) + 关键词索引 + matchTopic。
   每张卡中英双语 100% 同步；等级 初级→中级→进阶→大学→研究生→专家。
   由 mind.js 的自习引擎后台学习并自测。 */
const CARDS = [];
const LV_ZH = ['初级', '中级', '进阶', '大学', '研究生', '专家'];
const LV_EN = ['beginner', 'intermediate', 'advanced', 'undergraduate', 'graduate', 'expert'];

function P(lv, kw, zh, en) {
  const ks = String(kw).split('|');
  CARDS.push({
    id: CARDS.length,
    lv: lv,
    kw: ks,
    zh: String(zh),
    en: String(en),
    lvZh: LV_ZH[lv],
    lvEn: LV_EN[lv],
    nameZh: ks[0],
    nameEn: ks.find(k => /^[a-z]/i.test(k)) || ks[0],
  });
}

require('./psy_topics')(P);
require('./psy_topics2')(P);
require('./psy_topics3')(P);
require('./psy_topics4')(P);
require('./psy_topics5')(P);

const KW_INDEX = [];
for (const c of CARDS) for (const k of c.kw) KW_INDEX.push({ kw: k.toLowerCase(), c });

function matchTopic(ns) {
  const s = String(ns || '').toLowerCase();
  if (!s) return null;
  let best = null, bestLen = 0;
  for (const e of KW_INDEX) {
    if (e.kw.length <= bestLen) continue;
    if (/^[a-z0-9 \-*.]+$/.test(e.kw)) {
      let re;
      try { re = new RegExp('\\b' + e.kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b'); } catch (err) { continue; }
      if (!re.test(s)) continue;
    } else if (s.indexOf(e.kw) < 0) continue;
    best = e.c; bestLen = e.kw.length; best._mlen = e.kw.length; /* 第77阶段：记录实际命中的关键词长度，供跨科目仲裁 */
  }
  return best;
}

function topics() { return CARDS; }
function size() { return CARDS.length; }

module.exports = { matchTopic, topics, size };
