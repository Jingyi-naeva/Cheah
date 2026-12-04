'use strict';
/* 第72阶段：通用课程库基座（卡片 + 关键词索引 + matchTopic）
   与 psy.js 同构，供社会学/宗教学/场景描写课程共用。 */
const LV_ZH = ['初级', '中级', '进阶', '大学', '研究生', '专家'];
const LV_EN = ['beginner', 'intermediate', 'advanced', 'undergraduate', 'graduate', 'expert'];

function makeCourse() {
  const CARDS = [];
  const KW_INDEX = [];
  let built = false;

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

  function matchTopic(ns) {
    const s = String(ns || '').toLowerCase();
    if (!s) return null;
    if (!built) {
      for (const c of CARDS) for (const k of c.kw) KW_INDEX.push({ kw: k.toLowerCase(), c });
      built = true;
    }
    let best = null, bestEff = -Infinity;
    for (const e of KW_INDEX) {
      /* 第79阶段：疑问式关键词（什么是光/什么是化学）降级——专有名词同名打平时优先，不再让「什么是光合作用」被「什么是光」截走 */
      const isQ = /^(什么是|什么叫|为什么|怎么|为啥|^什么)/.test(e.kw) || /是什么$/.test(e.kw);
      const eff = e.kw.length - (isQ ? 100 : 0);
      if (eff <= bestEff) continue;
      if (/^[a-z0-9 \-*.]+$/.test(e.kw)) {
        let re;
        try { re = new RegExp('\\b' + e.kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b'); } catch (err) { continue; }
        if (!re.test(s)) continue;
      } else if (s.indexOf(e.kw) < 0) continue;
      best = e.c; bestEff = eff; best._mlen = eff; /* 第77阶段记录命中长度；第79阶段改为带疑问惩罚的有效长度，供跨科目仲裁 */
    }
    return best;
  }

  return { P, matchTopic, topics: () => CARDS, size: () => CARDS.length };
}

module.exports = { makeCourse, LV_ZH, LV_EN };
