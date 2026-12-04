'use strict';

/* 外界资料检索：全部免费、无需任何 key。
   来源：维基百科（百科/历史/文明）、Google News RSS（新闻时事）、维基语录（文学名句）。
   服务端运行（Render），所有调用带超时与静默降级，失败绝不影响正常聊天。 */

const TIMEOUT = 7000;

function stripHtml(s) {
  return String(s || '').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
}

async function fetchText(url) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { signal: ac.signal, headers: { 'User-Agent': 'RorLaDream/1.0 (interactive fiction engine)' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.text();
  } finally { clearTimeout(timer); }
}

async function fetchJson(url) { return JSON.parse(await fetchText(url)); }

/* ---------- 维基百科 ---------- */
async function searchWiki(query, lang) {
  const url = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&utf8=1&srlimit=4&origin=*`;
  const data = await fetchJson(url);
  const hits = (data.query && data.query.search) || [];
  return hits.map(h => ({
    title: h.title,
    snippet: stripHtml(h.snippet),
    lang,
    domain: 'wiki',
    url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(String(h.title).replace(/ /g, '_'))}`,
  }));
}

async function extractIntro(title, lang) {
  const url = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&format=json&utf8=1&redirects=1&titles=${encodeURIComponent(title)}&origin=*`;
  const data = await fetchJson(url);
  const pages = (data.query && data.query.pages) || {};
  const first = Object.values(pages)[0];
  if (!first || first.missing !== undefined) return '';
  return stripHtml(first.extract).slice(0, 700);
}

/* ---------- Google News RSS（免费无 key） ---------- */
function parseRssItems(xml, limit) {
  const items = [];
  const blocks = String(xml).split('<item>').slice(1, (limit || 5) + 1);
  for (const b of blocks) {
    const pick = (tag) => {
      const m = b.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
      if (!m) return '';
      let v = m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
      return stripHtml(v);
    };
    const title = pick('title');
    if (!title) continue;
    const link = (b.match(/<link[^>]*>([\s\S]*?)<\/link>/) || [])[1] || '';
    const source = pick('source') || 'Google News';
    items.push({ title, snippet: pick('description').slice(0, 300), source, date: pick('pubDate'), url: stripHtml(link), domain: 'news' });
  }
  return items;
}

async function searchNews(query, lang) {
  const hl = lang === 'en' ? 'en-US&gl=US&ceid=US:en' : 'zh-CN&gl=CN&ceid=CN:zh-Hans';
  const xml = await fetchText(`https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=${hl}`);
  return parseRssItems(xml, 4);
}

/* ---------- 维基语录（文学名句） ---------- */
async function searchQuote(query, lang) {
  const url = `https://${lang}.wikiquote.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&utf8=1&srlimit=3&origin=*`;
  const data = await fetchJson(url);
  const hits = (data.query && data.query.search) || [];
  return hits.map(h => ({
    title: h.title,
    snippet: stripHtml(h.snippet).slice(0, 300),
    lang,
    domain: 'literature',
    url: `https://${lang}.wikiquote.org/wiki/${encodeURIComponent(String(h.title).replace(/ /g, '_'))}`,
  }));
}

/* ---------- 领域路由 ---------- */

const DOMAIN_KEYWORDS = [
  ['news', /(新闻|时事|最新消息|最近发生|今天发生|breaking|news|时事热点)/i],
  ['literature', /(文学|诗句|诗|名句|名言|小说手法|写作手法|文学名著|quote|诗歌|散文)/i],
  ['psychology', /(心理|性格|人格|情绪|依恋|创伤|mbti|心理学|性格学|动机|behavior|psycholog|personality)/i],
  ['philosophy', /(哲学|神学|思想家|伦理|存在主义|形而上学|认识论|逻辑学|宗教思想|斯多葛|尼采|康德|苏格拉底|佛学|philosoph|theolog|ethic)/i],
  ['science', /(科学|物理|化学|生物|天文|宇宙|基因|量子|进化|科普|science|physic|biolog|astronom)/i],
  ['geography', /(地理|地图|气候带|地形|山脉|河流|洋流|板块|geograph|terrain|climate)/i],
  ['food', /(美食|菜系|食谱|料理|小吃|厨师|烹饪|味道|日料|中餐|法餐|西餐|餐厅|早茶|火锅|烧烤|cuisine|recipe|food|dish)/i],
  ['film', /(电影|导演|影片|好莱坞|影评|剧本|片场|电影史|film|movie|cinema|director)/i],
  ['fashion', /(时尚|服装|服饰|时装|穿搭|潮流|汉服|旗袍|fashion|clothing|outfit)/i],
  ['mystery', /(悬疑|推理|侦探|凶手|诡计|密室|破案|逻辑思考|mystery|detective|deduction)/i],
  ['civilization', /(文明|历史|古代|王朝|帝国|宗教|文化|习俗|civilization|history|ancient)/i],
];

function detectDomain(text) {
  for (const [d, re] of DOMAIN_KEYWORDS) if (re.test(text)) return d;
  return null;
}

/* 按领域检索：新闻→News RSS + 百科；文学→语录 + 百科；心理/文明→百科（带领域词增强） */
async function researchDomain(story, query, domain) {
  const q = String(query || '').trim().slice(0, 120);
  if (!q) return [];
  const lang = story.language === 'en' ? 'en' : 'zh';
  const alt = lang === 'zh' ? 'en' : 'zh';

  /* 各领域的检索计划（thunk，按需执行；并行量小，429 时退避重试） */
  const wikiL = (t, lg) => () => searchWiki(t, lg).catch(() => []);
  let jobs = [];
  if (domain === 'news') {
    jobs = [() => searchNews(q, lang).catch(() => []), wikiL(q, lang)];
  } else if (domain === 'literature') {
    jobs = [() => searchQuote(q, lang).catch(() => []), wikiL(q + (lang === 'zh' ? ' 文学' : ' literature'), lang)];
  } else if (domain === 'film') {
    jobs = [wikiL(q, lang), () => searchQuote(q, lang).catch(() => [])];
  } else if (domain === 'psychology') {
    const enq = /(心理|人格|psycholog)/i.test(q) ? q : (lang === 'zh' ? `${q} 心理学` : `${q} psychology`);
    jobs = [wikiL(q, lang), wikiL(enq, alt)];
  } else if (['philosophy', 'science', 'geography', 'food', 'fashion', 'mystery', 'civilization'].includes(domain)) {
    const boost = { philosophy: '哲学', science: '科学', geography: '地理', food: '美食', fashion: '时尚', mystery: '推理', civilization: '历史' }[domain];
    const enBoost = { philosophy: 'philosophy', science: 'science', geography: 'geography', food: 'cuisine', fashion: 'fashion', mystery: 'mystery fiction', civilization: 'history' }[domain];
    const enriched = new RegExp(`^${boost}$|^${enBoost}$`, 'i').test(q) ? q : `${q} ${boost}`;
    jobs = [wikiL(q, lang), wikiL(enriched, lang)];
  } else {
    return researchTopic(story, q);
  }

  const run = async (list, spacing) => {
    const acc = [];
    for (let i = 0; i < list.length; i++) {
      if (i > 0 && spacing) await new Promise(r => setTimeout(r, spacing));
      try { acc.push(...(await list[i]())); } catch {}
    }
    return acc;
  };

  const seen = new Set();
  const dedup = (arr) => {
    const out = [];
    for (const r of arr || []) {
      const key = r.title + '|' + r.url;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(r);
    }
    return out;
  };

  let merged = [];
  const parallel = await Promise.allSettled(jobs.map(fn => fn()));
  for (const s of parallel) if (s.status === 'fulfilled') merged.push(...dedup(s.value));

  /* 429 退避重试：2.5s 后串行重试 → 仍空则 4s 后换语种补查 */
  if (!merged.length) {
    await new Promise(r => setTimeout(r, 2500));
    merged = dedup(await run(jobs, 700));
    if (!merged.length) {
      await new Promise(r => setTimeout(r, 4000));
      merged = dedup(await run([wikiL(q, alt)], 0));
    }
  }

  const out = [];
  for (const r of merged.slice(0, 4)) {
    if (r.domain === 'wiki') {
      try { r.intro = await extractIntro(r.title, r.lang); } catch {}
    }
    out.push(r);
  }
  return out;
}

/* 主入口：按故事语言选维基语种，无结果时自动换语种补查 */
async function researchTopic(story, query) {
  const q = String(query || '').trim().slice(0, 120);
  if (!q) return [];
  const langs = story.language === 'en' ? ['en', 'zh'] : ['zh', 'en'];
  let results = [];
  for (const lang of langs) {
    try { results = await searchWiki(q, lang); } catch { continue; }
    if (results.length) break;
  }
  const out = [];
  for (const r of results.slice(0, 3)) {
    let intro = '';
    try { intro = await extractIntro(r.title, r.lang); } catch {}
    out.push({ ...r, intro });
  }
  return out;
}

/* 判断用户输入是否值得自动查资料：明确提问式，或触及任何知识领域关键词（AI 主动找资料） */
const HINT_RE = /(是谁|是什么|什么来头|历史|传说|原型|背景|资料|考据|典故|来历|真实|介绍一下|查一下|搜一下|什么意思|为什么|怎么|how|what is|who is|history of|tell me about|look ?up|research|news)/i;
function looksLikeResearch(text) {
  if (!text || text.length < 4) return false;
  if (HINT_RE.test(text)) return true;
  return detectDomain(text) !== null;
}

function refToMemoryLine(r) {
  const tag = { news: '📰新闻', literature: '📖文学', psychology: '🧠心理', wiki: '📚百科', civilization: '🏛文明', philosophy: '🤔哲学', science: '🔬科学', geography: '🗺地理', food: '🍜美食', film: '🎬电影', fashion: '👗时尚', mystery: '🔍悬疑' }[r.domain] || '📚资料';
  const body = r.intro || r.snippet || '';
  const date = r.date ? `（${r.date}）` : '';
  return `${tag}【${r.title}】${body}${date}（来源：${r.url}）`;
}

module.exports = {
  researchTopic, researchDomain, detectDomain, looksLikeResearch, refToMemoryLine,
  searchWiki, searchNews, searchQuote, extractIntro,
};
