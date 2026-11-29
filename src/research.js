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
  const jobs = [];
  if (domain === 'news') {
    jobs.push(searchNews(q, lang).catch(() => []), searchWiki(q, lang).catch(() => []));
  } else if (domain === 'literature') {
    jobs.push(searchQuote(q, lang).catch(() => []), searchWiki(q + (lang === 'zh' ? ' 文学' : ' literature'), lang).catch(() => []));
  } else if (domain === 'psychology') {
    const enriched = /(心理|人格|psycholog)/i.test(q) ? q : (lang === 'zh' ? `${q} 心理学` : `${q} psychology`);
    jobs.push(searchWiki(q, lang).catch(() => []), searchWiki(enriched, alt).catch(() => []));
  } else if (domain === 'civilization') {
    jobs.push(searchWiki(q, lang).catch(() => []), searchWiki(q, alt).catch(() => []));
  } else {
    return researchTopic(story, q);
  }
  const settled = await Promise.allSettled(jobs);
  const merged = [];
  const seen = new Set();
  for (const s of settled) {
    if (s.status !== 'fulfilled') continue;
    for (const r of s.value) {
      const key = r.title + '|' + r.url;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(r);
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

/* 判断用户输入是否是资料型提问（用于 AI 自动查资料） */
const HINT_RE = /(是谁|是什么|什么来头|历史|传说|原型|背景|资料|考据|典故|来历|真实|介绍一下|查一下|搜一下|新闻|时事|心理|性格|文明|文学|what is|who is|history of|tell me about|look ?up|research|news)/i;
function looksLikeResearch(text) {
  if (!text || text.length < 4) return false;
  return HINT_RE.test(text);
}

function refToMemoryLine(r) {
  const tag = { news: '📰新闻', literature: '📖文学', psychology: '🧠心理', wiki: '📚百科', civilization: '🏛文明' }[r.domain] || '📚资料';
  const body = r.intro || r.snippet || '';
  const date = r.date ? `（${r.date}）` : '';
  return `${tag}【${r.title}】${body}${date}（来源：${r.url}）`;
}

module.exports = {
  researchTopic, researchDomain, detectDomain, looksLikeResearch, refToMemoryLine,
  searchWiki, searchNews, searchQuote, extractIntro,
};
