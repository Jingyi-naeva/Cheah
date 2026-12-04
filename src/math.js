// 第68阶段：数学自习引擎 —— 从幼儿园到博士的数学课程 + 安全算式求值（零依赖、无外部AI）
// - evaluate(expr): 手写递归下降解析器，支持 + - * / % ^ ! 括号 与 sqrt/cbrt/abs/log/ln/exp/sin/cos/tan/min/max/round/floor/ceil/pi/e
// - calcQuery(ns): 把「3+5*2等于几」「what is 12*7」「2的平方」等归一成可求值的算式；不是数学就返回 null
// - topics(): 双语数学课程库（lv0 幼儿园 → lv6 博士），matchTopic(ns): 关键词命中课程

const FN1 = {
  sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, log: Math.log10 || function (x) { return Math.log(x) / Math.LN10; },
  ln: Math.log, exp: Math.exp, sin: Math.sin, cos: Math.cos, tan: Math.tan,
  round: Math.round, floor: Math.floor, ceil: Math.ceil,
};
const FN2 = { min: Math.min, max: Math.max, pow: Math.pow };

function tokenize(s) {
  const toks = [];
  let i = 0;
  s = String(s || '').replace(/\s+/g, '');
  while (i < s.length) {
    const c = s[i];
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(s[i + 1] || ''))) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      const numStr = s.slice(i, j);
      if ((numStr.match(/\./g) || []).length > 1) throw new Error('bad number');
      toks.push({ t: 'num', v: parseFloat(numStr) });
      i = j;
    } else if (/[a-zA-Z]/.test(c)) {
      let j = i;
      while (j < s.length && /[a-zA-Z0-9]/.test(s[j])) j++;
      toks.push({ t: 'id', v: s.slice(i, j) });
      i = j;
    } else if ('+-*/^%(),!'.indexOf(c) >= 0) {
      toks.push({ t: 'op', v: c });
      i++;
    } else {
      throw new Error('bad char ' + c);
    }
  }
  return toks;
}

function applyFn(name, args) {
  if (FN1[name] && args.length === 1) return FN1[name](args[0]);
  if (FN2[name] && args.length === 2) return FN2[name](args[0], args[1]);
  throw new Error('unknown fn ' + name);
}

function evaluate(expr) {
  try {
    const toks = tokenize(expr);
    if (!toks.length) return { ok: false, val: null };
    let p = 0;
    function peek() { return toks[p]; }
    function next() { return toks[p++]; }
    function expr_() {
      let v = term();
      while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        const o = next().v; const r = term();
        v = o === '+' ? v + r : v - r;
      }
      return v;
    }
    function term() {
      let v = unary();
      while (peek() && peek().t === 'op' && (peek().v === '*' || peek().v === '/' || peek().v === '%')) {
        const o = next().v; const r = unary();
        if (o === '*') v = v * r;
        else {
          if (r === 0) throw new Error('div0');
          v = o === '/' ? v / r : v % r;
        }
      }
      return v;
    }
    function unary() {
      if (peek() && peek().t === 'op' && peek().v === '-') { next(); return -unary(); }
      if (peek() && peek().t === 'op' && peek().v === '+') { next(); return unary(); }
      return power();
    }
    function power() {
      let v = postfix();
      if (peek() && peek().t === 'op' && peek().v === '^') { next(); const r = unary(); v = Math.pow(v, r); }
      return v;
    }
    function postfix() {
      let v = primary();
      while (peek() && peek().t === 'op' && peek().v === '!') {
        next();
        if (v < 0 || v > 170 || Math.floor(v) !== v) throw new Error('fact');
        let f = 1;
        for (let k = 2; k <= v; k++) f *= k;
        v = f;
      }
      return v;
    }
    function primary() {
      const t = next();
      if (!t) throw new Error('eof');
      if (t.t === 'num') return t.v;
      if (t.t === 'op' && t.v === '(') {
        const v = expr_();
        if (!peek() || next().v !== ')') throw new Error('paren');
        return v;
      }
      if (t.t === 'id') {
        const name = t.v.toLowerCase();
        if (peek() && peek().t === 'op' && peek().v === '(') {
          next();
          const args = [expr_()];
          while (peek() && peek().t === 'op' && peek().v === ',') { next(); args.push(expr_()); }
          if (!peek() || next().v !== ')') throw new Error('paren');
          return applyFn(name, args);
        }
        if (name === 'pi') return Math.PI;
        if (name === 'e') return Math.E;
        throw new Error('bare id');
      }
      throw new Error('unexpected');
    }
    const val = expr_();
    if (p !== toks.length) throw new Error('trailing');
    if (typeof val !== 'number' || isNaN(val) || !isFinite(val)) throw new Error('nan');
    let out = Math.abs(val) < 1e-12 ? 0 : val;
    out = Math.round(out * 1e10) / 1e10;
    return { ok: true, val: String(out) };
  } catch (e) {
    return { ok: false, val: null };
  }
}

// 把一句话归一成算式；看不懂/不是数学就返回 null
function calcQuery(ns) {
  let s = String(ns || '').trim();
  if (!s) return null;
  s = s.replace(/？/g, '?').replace(/！/g, '!').replace(/？/g, '?').replace(/！/g, '!');
  const hasFn = /的平方|的立方|的平方根|的立方根|的阶乘|开平方|开方|平方根|立方根|sqrt|√|阶乘|factorial|\b(log|ln|exp|sin|cos|tan)\b/i.test(s);
  if (!/[0-9]/.test(s) && !hasFn) return null;

  s = s.replace(/（/g, '(').replace(/）/g, ')').replace(/×/g, '*').replace(/÷/g, '/').replace(/√/g, 'sqrt').replace(/－/g, '-').replace(/＋/g, '+');
  s = s.replace(/([0-9][0-9.]*)\s*的平方根/g, 'sqrt($1)');
  s = s.replace(/([0-9][0-9.]*)\s*的立方根/g, 'cbrt($1)');
  s = s.replace(/([0-9][0-9.]*)\s*的阶乘/g, '$1!');
  s = s.replace(/([0-9\)）])\s*加\s*(?=[0-9\(（])/g, '$1+');
  s = s.replace(/([0-9\)）])\s*减\s*(?=[0-9\(（])/g, '$1-');
  s = s.replace(/([0-9\)）])\s*乘(?:以|上)?\s*(?=[0-9\(（])/g, '$1*');
  s = s.replace(/([0-9\)）])\s*除以\s*(?=[0-9\(（])/g, '$1/');
  s = s.replace(/([0-9\)）])\s*除\s*(?=[0-9\(（])/g, '$1/');
  s = s.replace(/的平方/g, '^2').replace(/的立方/g, '^3');
  s = s.replace(/开平方|平方根|开方/g, 'sqrt').replace(/开立方|立方根/g, 'cbrt');
  s = s.replace(/([0-9.]+)\s*%\s*(?:of\s*)?(?:的)?\s*([0-9.]+)/gi, '($1/100)*$2');
  const opBetween = /([0-9)%!])\s*[+\-*/^%]\s*[0-9(]/.test(s);
  if (!opBetween && !/(sqrt|cbrt|pi|log|ln|exp|sin|cos|tan|abs|min|max|round|floor|ceil)/i.test(s) && !/\d\s*!/.test(s)) return null;
  const askCue = /等于几|等于多少|等于啥|是多少|结果|=?\s*\?|what|calculate|compute|solve|answer|求|算/i.test(s);
  if (!askCue && /等于|是/.test(s)) return null;
  if (!askCue && s.length > 16) return null;
  s = s.replace(/(求|算|计算)(?=[0-9\(（√s])/g, ' ');
  s = s.replace(/(等于几|等于多少|等于|是多少|等于几多|等于啥|结果是多少|结果|=?\s*\?|what is|what's|whats|calculate|compute|solve|answer|tell me|什么是|啥是|什么叫做|解释一下|介绍一下|please)/gi, ' ');
  s = s.replace(/=\s*$/g, '').replace(/^[\s=:，,]+/, '').trim();
  if (!s) return null;
  if (!/^[\s0-9a-z+\-*/^%().,!]+$/i.test(s)) return null;
  if (!/[0-9]/.test(s) && !/(sqrt|cbrt|pi|log|ln|exp|sin|cos|tan|abs|min|max|round|floor|ceil)/i.test(s)) return null;
  return s;
}

const LV_ZH = ['幼儿园', '小学', '初中', '高中', '大学本科', '研究生', '博士'];
const LV_EN = ['kindergarten', 'primary school', 'junior high school', 'senior high school', 'undergraduate', 'graduate', 'PhD'];
const TOPICS = [];
function T(lv, kw, zh, en) {
  TOPICS.push({ id: TOPICS.length, lv: lv, kw: kw.split('|'), zh: zh, en: en, lvZh: LV_ZH[lv], lvEn: LV_EN[lv], nameZh: kw.split('|')[0], nameEn: (kw.split('|').find(function (k) { return /^[a-z]/i.test(k); }) || kw.split('|')[0]) });
}

require('./math_topics0')(T);
require('./math_topics')(T);
require('./math_topics2')(T);
require('./math_topics3')(T);
require('./math_topics4')(T);

const KW_INDEX = [];
function buildIndex() {
  for (const tp of TOPICS) for (const k of tp.kw) KW_INDEX.push({ kw: k.toLowerCase(), tp: tp });
}
buildIndex();
function topics() { return TOPICS; }
function size() { return TOPICS.length; }
function matchTopic(ns) {
  const s = String(ns || '').toLowerCase();
  if (!s) return null;
  let best = null, bestEff = -Infinity;
  for (const e of KW_INDEX) {
    /* 第79阶段：疑问式关键词降级——专有名词打平时优先 */
    const isQ = /^(什么是|什么叫|为什么|怎么|为啥|^什么)/.test(e.kw) || /是什么$/.test(e.kw);
    const eff = e.kw.length - (isQ ? 100 : 0);
    if (eff <= bestEff) continue;
    if (/^[a-z0-9 \-*.]+$/.test(e.kw)) {
      const re = new RegExp('\\b' + e.kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b');
      if (!re.test(s)) continue;
    } else if (s.indexOf(e.kw) < 0) continue;
    best = e.tp; bestEff = eff; best._mlen = eff; /* 第77阶段记录命中长度；第79阶段改为带疑问惩罚的有效长度 */
  }
  return best;
}

module.exports = { evaluate, calcQuery, topics, size, matchTopic };
