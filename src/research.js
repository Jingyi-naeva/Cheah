'use strict';

/* 外界资料检索：维基百科公开 API（免费、无需任何 key）。
   服务端在 Render 上运行，网络通畅；所有调用带超时与静默降级，失败绝不影响正常聊天。 */

const TIMEOUT = 7000;

function stripHtml(s) {
  return String(s || '').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
}

async function fetchJson(url) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { signal: ac.signal, headers: { 'User-Agent': 'RorLaDream/1.0 (interactive fiction engine)' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally { clearTimeout(timer); }
}

async function searchWiki(query, lang) {
  const url = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&utf8=1&srlimit=4&origin=*`;
  const data = await fetchJson(url);
  const hits = (data.query && data.query.search) || [];
  return hits.map(h => ({
    title: h.title,
    snippet: stripHtml(h.snippet),
    lang,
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
const HINT_RE = /(是谁|是什么|什么来头|历史|传说|原型|背景|资料|考据|典故|来历|真实|介绍一下|查一下|搜一下|what is|who is|history of|tell me about|look ?up|research)/i;
function looksLikeResearch(text) {
  if (!text || text.length < 4) return false;
  return HINT_RE.test(text);
}

function refToMemoryLine(r) {
  const body = r.intro || r.snippet || '';
  return `【${r.title}】${body}（来源：${r.url}）`;
}

module.exports = { researchTopic, looksLikeResearch, refToMemoryLine, searchWiki, extractIntro };
