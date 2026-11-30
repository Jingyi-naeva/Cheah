'use strict';
const store = require('./store');

/* ============ 天生本能（内置的最小底座，其余全部靠后天学习） ============ */

const STOPWORDS = new Set(('的了是在我和你他她它它们您咱们这那个有没人什么怎么为什么谁哪' +
  '哪里什么时候如何会不会能不能是不是好不好吗呢吧啊呀哦嗯哦噢嘛啦咯呗哈嘿' +
  '也都很就还才只被把给让向往从对跟和以及或者但是因为所以如果虽然然而' +
  'the a an and or of to in on at is are was were be been being i you he she it we they ' +
  'this that these those what how why who where when do does did done can could will would ' +
  'shall should may might must have has had not no yes so if but for with about').split(' '));

const POS_SEED = { '喜欢': 0.8, '爱': 0.9, '开心': 0.8, '高兴': 0.8, '快乐': 0.8, '谢谢': 0.7, '感谢': 0.7, '棒': 0.7, '厉害': 0.7, '太好了': 0.8, '美': 0.6, '好玩': 0.7, '哈哈': 0.6, '笑': 0.4, '幸福': 0.8, '聪明': 0.7, 'love': 0.9, 'like': 0.6, 'happy': 0.8, 'thanks': 0.7, 'great': 0.7, 'good': 0.6, 'nice': 0.6 };
const NEG_SEED = { '讨厌': -0.8, '恨': -0.9, '难过': -0.8, '伤心': -0.8, '生气': -0.7, '愤怒': -0.8, '害怕': -0.7, '恐惧': -0.7, '烦': -0.6, '哭': -0.6, '累': -0.5, '坏': -0.6, '垃圾': -0.8, '丑': -0.6, '蠢': -0.7, '笨': -0.6, '痛': -0.7, '孤独': -0.7, 'hate': -0.9, 'sad': -0.8, 'angry': -0.7, 'bad': -0.6, 'awful': -0.7, 'tired': -0.5, 'cry': -0.6 };

const TEMPLATES = {
  zh: {
    recall: [
      '我记得你说过：「{mem}」',
      '关于{topic}，我记着一条：「{mem}」',
      '你提到{topic}，这让我想起：「{mem}」',
    ],
    guess: [
      '我不太懂「{topic}」，它是什么意思？',
      '「{topic}」这个词对我来说是空白的。你能讲讲吗？',
      '我在脑子里搜了一圈「{topic}」，什么都没找到。教教我？',
    ],
    feel: {
      pos: ['听起来不错，我也记下了。', '这样挺好。后来呢？', '嗯，这让我想到一些好的东西。'],
      neg: ['听起来你不太好。想多说说吗？', '我可能不懂那种感受，但我在听。', '辛苦了。这件事我记住了。'],
      mid: ['我在听。', '嗯，继续说。', '然后呢？', '这句话我记住了。'],
    },
    learned: '学会了。下次再问「{q}」我就知道怎么答了。',
    noFact: '嗯，这条我记下了。',
    unknown: '这个我还不会。把答案直接发给我，我就学会了；或者换个说法再问一次。',
  },
  en: {
    recall: [
      'I remember you said: "{mem}"',
      'About {topic} — I recall: "{mem}"',
      '"{mem}" — that is what I learned about {topic}',
    ],
    guess: [
      'I do not understand "{topic}" yet. What does it mean?',
      '"{topic}" is a blank spot in my mind. Can you explain?',
      'I searched my mind for "{topic}" and found nothing. Teach me?',
    ],
    feel: {
      pos: ['Sounds good — noted.', 'Nice. Tell me more?', 'That makes me think of good things.'],
      neg: ['You do not sound well. Want to talk about it?', 'I may not understand that feeling, but I am listening.', 'That sounds hard. I will remember this.'],
      mid: ['I am listening.', 'Go on.', 'And then?', 'I will remember that.'],
    },
    learned: 'Learned. Next time someone asks "{q}" I will know.',
    noFact: 'Okay, I have noted that.',
    unknown: 'I do not know this yet. Send me the answer and I will learn it, or ask another way.',
  },
  mirror: {
    recall: ['{mem}'],
    guess: ['{topic}?'],
    feel: { pos: ['{mem}'], neg: ['{mem}'], mid: ['{mem}'] },
    learned: '{q} → {a}',
    noFact: '{mem}',
    unknown: '?',
  },
};

/* ============ 分词（任何语言：CJK/日文/泰文按二元组，其他文字按词） ============ */

const BIGRAM_SCRIPT = /[\u4e00-\u9fff\u3040-\u30ff\u3400-\u4dbf\u0e00-\u0e7f]/;
const SCRIPT_RUN = /[\u4e00-\u9fff\u3040-\u30ff\u3400-\u4dbf\u0e00-\u0e7f]+|\p{L}+|\p{N}+/gu;

function normalize(text) {
  return String(text || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function tokenize(text) {
  const s = normalize(text).replace(/[^\p{L}\p{N}\s]/gu, ' ');
  const out = [];
  for (const chunk of s.split(' ').filter(Boolean)) {
    if (BIGRAM_SCRIPT.test(chunk) && /^[\u4e00-\u9fff\u3040-\u30ff\u3400-\u4dbf\u0e00-\u0e7f]+$/.test(chunk)) {
      if (chunk.length === 1) { out.push(chunk); continue; }
      for (let i = 0; i < chunk.length - 1; i++) out.push(chunk.slice(i, i + 2));
    } else if (/^\p{L}+$|^\p{N}+$/.test(chunk)) {
      out.push(chunk);
    } else {
      for (const m of chunk.matchAll(SCRIPT_RUN)) {
        const t = m[0];
        if (BIGRAM_SCRIPT.test(t) && t.length > 1) {
          for (let i = 0; i < t.length - 1; i++) out.push(t.slice(i, i + 2));
        } else {
          out.push(t);
        }
      }
    }
  }
  return [...new Set(out)].filter(t => t && !STOPWORDS.has(t) && !/^\p{N}+$/u.test(t)).slice(0, 40);
}

function detectLang(text) {
  const s = normalize(text);
  if (/[\u4e00-\u9fff]/.test(s)) return 'zh';
  if (/[\u3040-\u30ff]/.test(s)) return 'ja';
  if (/[\uac00-\ud7af]/.test(s)) return 'ko';
  if (/[\u0400-\u04ff]/.test(s)) return 'ru';
  if (/[a-z]/.test(s)) return 'en';
  return 'xx';
}

function tplPack(lang) {
  return TEMPLATES[lang] || (lang === 'ja' || lang === 'ko' || lang === 'ru' ? TEMPLATES.en : TEMPLATES.mirror);
}

function isQuestion(text) {
  const s = normalize(text);
  return /[?？]$/.test(s) || /(吗|么)$/.test(s) ||
    /(是什么|怎么|为什么|什么样|多少|谁|哪里|哪儿|什么时候|如何|能不能|是不是|有没有)/.test(s) ||
    /\b(what|how|why|who|where|when|which)\b/.test(s);
}

/* ============ 记忆与联想 ============ */

const lexCache = new Map();
const metaCache = new Map();
const sessionCtx = new Map();

function loadLexCache() {
  lexCache.clear();
  for (const row of store.all('SELECT word, freq, valence FROM lex')) {
    lexCache.set(row.word, { freq: row.freq, valence: row.valence });
  }
}

function wordWeight(word) {
  const row = lexCache.get(word);
  return 1 / Math.log(2 + (row ? row.freq : 0));
}

function getMeta(k, dflt) {
  if (metaCache.has(k)) return metaCache.get(k);
  const row = store.get('SELECT v FROM meta WHERE k = ?', k);
  const v = row ? row.v : dflt;
  metaCache.set(k, v);
  return v;
}
function setMeta(k, v) {
  metaCache.set(k, String(v));
  store.run('INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, String(v));
}
function bumpMetaCounter(k, by) {
  const n = Number(getMeta(k, '0')) + by;
  setMeta(k, String(n));
  return n;
}

function sessionContext(sessionId) {
  if (!sessionCtx.has(sessionId)) sessionCtx.set(sessionId, { tokens: [], lang: null });
  return sessionCtx.get(sessionId);
}
function pushContext(sessionId, tokens, lang) {
  const ctx = sessionContext(sessionId);
  ctx.tokens = [...ctx.tokens, ...tokens].slice(-40);
  if (lang !== 'xx') ctx.lang = lang;
  if (sessionCtx.size > 5000) sessionCtx.clear();
}

function seedValence(tokens) {
  let sum = 0, hits = 0;
  for (const t of tokens) {
    if (POS_SEED[t]) { sum += POS_SEED[t]; hits++; }
    if (NEG_SEED[t]) { sum += NEG_SEED[t]; hits++; }
  }
  return hits ? Math.max(-1, Math.min(1, sum)) : 0;
}

function learnUtterance(text, tokens, sessionId) {
  const val = seedValence(tokens);
  const stmts = [{
    sql: 'INSERT INTO memories (role, text, tokens, strength, valence, session_id) VALUES (?, ?, ?, ?, ?, ?)',
    params: ['user', text, tokens.join(' '), 1.0, val, sessionId || ''],
  }];
  const lexSeen = new Set();
  for (const t of tokens) {
    if (lexSeen.has(t)) continue;
    lexSeen.add(t);
    stmts.push({
      sql: 'INSERT INTO lex (word, freq, valence) VALUES (?, 1, ?) ON CONFLICT(word) DO UPDATE SET freq = freq + 1',
      params: [t, POS_SEED[t] || NEG_SEED[t] || 0],
    });
  }
  const seen = new Set();
  for (let i = 0; i < tokens.length; i++) {
    for (let j = i + 1; j < Math.min(tokens.length, i + 3); j++) {
      const [a, b] = [tokens[i], tokens[j]].sort();
      const key = a + '\t' + b;
      if (seen.has(key) || a === b) continue;
      seen.add(key);
      stmts.push({
        sql: 'INSERT INTO assoc (a, b, w) VALUES (?, ?, 1) ON CONFLICT(a, b) DO UPDATE SET w = w + 1',
        params: [a, b],
      });
    }
  }
  store.batch(stmts);
  return val;
}

function similarity(tokensA, tokensB) {
  if (!tokensA.length || !tokensB.length) return 0;
  const setB = new Map();
  for (const t of tokensB) setB.set(t, (setB.get(t) || 0) + wordWeight(t));
  let dot = 0, na = 0;
  for (const t of tokensA) { const w = wordWeight(t); na += w * w; if (setB.has(t)) dot += w * setB.get(t); }
  let nb = 0;
  for (const w of setB.values()) nb += w * w;
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}

function parseTokens(s) { return s ? s.split(' ').filter(Boolean) : []; }

function bestQaMatch(tokens) {
  let best = null;
  for (const row of store.all('SELECT id, pattern, answer, score FROM qa ORDER BY score DESC LIMIT 300')) {
    const sim = similarity(tokens, parseTokens(row.pattern));
    if (sim > 0.42 && (!best || sim > best.sim)) best = { sim, answer: row.answer, id: row.id };
  }
  return best;
}

function bestFactMatch(tokens) {
  let best = null;
  for (const row of store.all('SELECT id, subject, statement, tokens FROM facts ORDER BY id DESC LIMIT 300')) {
    const subjTokens = parseTokens(row.tokens);
    const subjSim = similarity(tokens, subjTokens);
    const fullSim = similarity(tokens, subjTokens.concat(tokenize(row.statement)));
    const score = Math.max(subjSim, fullSim * 0.9);
    if (score > 0.3 && (!best || score > best.score)) best = { score, statement: row.statement, id: row.id };
  }
  return best;
}

function bestMemoryMatches(tokens, excludeText, ctxTokens, limit = 3) {
  const rows = store.all('SELECT id, text, tokens, valence FROM memories WHERE role = ? ORDER BY id DESC LIMIT 500', 'user');
  const scored = [];
  for (const row of rows) {
    if (excludeText && row.text === excludeText) continue;
    const rowTokens = parseTokens(row.tokens);
    const sim = similarity(tokens, rowTokens);
    const ctxSim = ctxTokens && ctxTokens.length ? similarity(ctxTokens, rowTokens) : 0;
    const blended = ctxSim > 0 ? sim * 0.7 + ctxSim * 0.3 : sim;
    if (blended > 0.12) scored.push({ sim: blended, text: row.text, valence: row.valence, id: row.id });
  }
  scored.sort((a, b) => b.sim - a.sim);
  return scored.slice(0, limit);
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function composeRecall(pack, tokens, mem) {
  const topic = tokens.find(t => (lexCache.get(t) || { freq: 0 }).freq <= 2) || tokens[0] || (pack === TEMPLATES.en ? 'this' : '这个');
  return pick(pack.recall).replace('{mem}', mem.text.slice(0, 120)).replace('{topic}', topic);
}

function associateWithReply(inputTokens, replyText) {
  const replyTokens = tokenize(replyText).slice(0, 12);
  const stmts = [];
  for (const t of replyTokens) {
    for (const u of inputTokens.slice(0, 5)) {
      const [a, b] = [t, u].sort();
      if (a === b) continue;
      stmts.push({
        sql: 'INSERT INTO assoc (a, b, w) VALUES (?, ?, 0.3) ON CONFLICT(a, b) DO UPDATE SET w = w + 0.3',
        params: [a, b],
      });
    }
  }
  if (stmts.length) store.batch(stmts);
}

/* ============ 知识：事实抽取（A是B / A is B / A 的意思是 B …） ============ */

const FACT_RE = /^(.{1,24}?)\s*(是|就是|是指|的意思是|意思是| means | is | are | refers to | = )\s*(.{1,120})$/i;

function extractFact(text) {
  const s = normalize(text);
  if (isQuestion(s)) return null;
  const m = s.match(FACT_RE);
  if (!m) return null;
  const subject = m[1].trim();
  const predicate = m[2].trim();
  const object = m[3].trim();
  if (!subject || !object) return null;
  if (STOPWORDS.has(subject) || tokenize(subject).length === 0) return null;
  return {
    subject,
    statement: subject + (predicate.match(/[a-z]/i) ? ' ' + predicate + ' ' : predicate) + object,
    tokens: tokenize(subject + ' ' + object),
  };
}

/* ============ 反思：产生自主想法 ============ */

function reflect() {
  const asked = getMeta('thought_keys', '');
  const askedSet = new Set(asked ? asked.split('|') : []);
  const pairs = store.all('SELECT a, b, w FROM assoc WHERE w >= 2.5 ORDER BY w DESC LIMIT 40');
  const newKeys = [];
  let thought = null;
  for (const p of pairs) {
    const key = p.a + '+' + p.b;
    if (!askedSet.has(key)) {
      askedSet.add(key);
      newKeys.push(key);
      thought = '我注意到「' + p.a + '」和「' + p.b + '」在我脑中经常一起出现，它们到底有什么关系？';
      break;
    }
  }
  if (!thought) {
    const rare = store.all('SELECT word FROM lex WHERE freq <= 2 ORDER BY word LIMIT 60');
    for (const r of rare) {
      const key = 'word+' + r.word;
      if (!askedSet.has(key)) {
        askedSet.add(key);
        newKeys.push(key);
        thought = '我一直在想「' + r.word + '」是什么意思，但还没想明白。';
        break;
      }
    }
  }
  if (newKeys.length) {
    setMeta('thought_keys', [...askedSet].slice(-200).join('|'));
    store.run('INSERT INTO memories (role, text, tokens, strength) VALUES (?, ?, ?, ?)',
      'thought', thought, tokenize(thought).join(' '), 1.0);
  }
  return thought;
}

function reflectIfDue() {
  const n = Number(getMeta('total_utterances', '0'));
  if (n > 0 && n % 8 === 0) return reflect();
  return null;
}

/* ============ 主入口：思考并回应 ============ */

function respond(rawText, sessionId) {
  const text = String(rawText || '').trim().slice(0, 1000);
  if (!text) return { reply: '……', thought: null };

  const sid = sessionId || 'default';
  const lang = detectLang(text);
  const pack = tplPack(lang);
  const tokens = tokenize(text);
  pushContext(sid, tokens, lang);
  const ctx = sessionContext(sid);

  const pending = getMeta('pending_' + sid, '');

  if (pending) {
    setMeta('pending_' + sid, '');
    store.batch([
      { sql: 'INSERT INTO qa (pattern, answer, score) VALUES (?, ?, 9)', params: [pending, text] },
      { sql: 'INSERT INTO memories (role, text, tokens, strength) VALUES (?, ?, ?, ?)', params: ['mind', text, tokens.join(' '), 1.2] },
    ]);
    bumpMetaCounter('total_utterances', 1);
    loadLexCache();
    return { reply: pack.learned.replace('{q}', pending.slice(0, 60)).replace('{a}', text.slice(0, 60)), thought: reflectIfDue() };
  }

  const val = learnUtterance(text, tokens, sid);
  bumpMetaCounter('total_utterances', 1);
  loadLexCache();

  if (isQuestion(text)) {
    const qa = bestQaMatch(tokens);
    if (qa) {
      store.run('UPDATE qa SET uses = uses + 1, score = score - 0.05 WHERE id = ?', qa.id);
      return { reply: qa.answer, thought: reflectIfDue() };
    }
    const fact = bestFactMatch(tokens);
    if (fact) {
      return { reply: fact.statement, thought: reflectIfDue() };
    }
    const mems = bestMemoryMatches(tokens, text, ctx.tokens);
    if (mems.length && mems[0].sim >= 0.25) {
      return { reply: composeRecall(pack, tokens, mems[0]), thought: reflectIfDue() };
    }
    setMeta('pending_' + sid, tokens.join(' '));
    return { reply: pack.unknown, thought: reflectIfDue() };
  }

  const fact = extractFact(text);
  if (fact) {
    store.batch([
      { sql: 'INSERT INTO facts (subject, statement, tokens) VALUES (?, ?, ?)', params: [fact.subject, fact.statement, fact.tokens.join(' ')] },
      { sql: 'INSERT INTO memories (role, text, tokens, strength, valence) VALUES (?, ?, ?, ?, ?)', params: ['mind', fact.statement, fact.tokens.join(' '), 1.2, val] },
    ]);
    return { reply: pick(pack.feel.mid), thought: reflectIfDue() };
  }

  const mems = bestMemoryMatches(tokens, text, ctx.tokens);
  let reply;
  if (mems.length && mems[0].sim >= 0.3) {
    reply = composeRecall(pack, tokens, mems[0]);
  } else if (val <= -0.4) {
    reply = pick(pack.feel.neg);
  } else if (val >= 0.4) {
    reply = pick(pack.feel.pos);
  } else {
    const novel = tokens.filter(t => (lexCache.get(t) || { freq: 1 }).freq <= 2);
    reply = novel.length
      ? pick(pack.guess).replace('{topic}', novel[0])
      : pick(pack.feel.mid);
  }
  associateWithReply(tokens, reply);
  store.run('INSERT INTO memories (role, text, tokens, strength, valence) VALUES (?, ?, ?, ?, ?)',
    'mind', reply, tokenize(reply).join(' '), 0.8, val);
  return { reply, thought: reflectIfDue() };
}

/* ============ 教学、反馈、状态 ============ */

function teach(pattern, answer) {
  const p = tokenize(pattern).join(' ');
  if (!p || !answer) return false;
  store.run('INSERT INTO qa (pattern, answer, score) VALUES (?, ?, 9)', p, String(answer).slice(0, 1000));
  return true;
}

function feedback(text, delta) {
  const tokens = tokenize(text).slice(0, 10);
  if (!tokens.length) return false;
  const stmts = tokens.map(t => ({
    sql: 'INSERT INTO lex (word, freq, valence) VALUES (?, 1, ?) ON CONFLICT(word) DO UPDATE SET valence = MAX(-1, MIN(1, valence + ?))',
    params: [t, delta * 0.2, delta * 0.2],
  }));
  store.batch(stmts);
  loadLexCache();
  return true;
}

function history(limit = 50) {
  return store.all(
    'SELECT id, role, text, created_at FROM memories WHERE role IN (?, ?, ?) ORDER BY id DESC LIMIT ?',
    'user', 'mind', 'thought', Math.min(limit, 200)
  ).reverse();
}

function stats() {
  const m = store.get('SELECT COUNT(*) AS n FROM memories');
  const v = store.get('SELECT COUNT(*) AS n FROM lex');
  const q = store.get('SELECT COUNT(*) AS n FROM qa');
  const a = store.get('SELECT COUNT(*) AS n FROM assoc');
  const t = store.get('SELECT COUNT(*) AS n FROM memories WHERE role = ?', 'thought');
  const f = store.get('SELECT COUNT(*) AS n FROM facts');
  return { memories: m.n, vocab: v.n, qa: q.n, associations: a.n, thoughts: t.n, facts: f.n };
}

loadLexCache();

module.exports = { respond, teach, feedback, pendingFor: (s) => getMeta('pending_' + (s || 'default'), ''), history, stats, tokenize, normalize, detectLang, isQuestion };
