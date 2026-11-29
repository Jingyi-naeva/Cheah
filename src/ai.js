'use strict';

const IMAGE_ENDPOINT = 'https://image.pollinations.ai/prompt/';

/* 多供应商免费 AI 池：配置了哪家 key 就用哪家；限流(429/402)自动切换下一家；
   全部失败时回落到 Pollinations 免费匿名接口（带排队节流）。 */

const PROVIDERS = [];
function addProvider(p) { PROVIDERS.push(p); }

addProvider({
  name: 'zhipu',
  baseUrl: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
  key: process.env.ZHIPU_API_KEY,
  model: process.env.ZHIPU_MODEL || 'glm-4.7-flash',
  interval: 2000,
});
addProvider({
  name: 'siliconflow',
  baseUrl: 'https://api.siliconflow.cn/v1/chat/completions',
  key: process.env.SILICONFLOW_API_KEY,
  model: process.env.SILICONFLOW_MODEL || 'Qwen/Qwen3-8B',
  interval: 2500,
});
addProvider({
  name: 'modelscope',
  baseUrl: 'https://api-inference.modelscope.cn/v1/chat/completions',
  key: process.env.MODELSCOPE_TOKEN,
  model: process.env.MODELSCOPE_MODEL || 'Qwen/Qwen3-8B',
  interval: 2500,
});
addProvider({
  name: 'dashscope',
  baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
  key: process.env.DASHSCOPE_API_KEY,
  model: process.env.DASHSCOPE_MODEL || 'qwen-turbo',
  interval: 2500,
});
addProvider({
  name: 'qianfan',
  baseUrl: 'https://qianfan.baidubce.com/v2/chat/completions',
  key: process.env.QIANFAN_API_KEY,
  model: process.env.QIANFAN_MODEL || 'ernie-speed-128k',
  interval: 2500,
});
addProvider({
  name: 'hunyuan',
  baseUrl: 'https://api.hunyuan.cloud.tencent.com/v1/chat/completions',
  key: process.env.HUNYUAN_API_KEY,
  model: process.env.HUNYUAN_MODEL || 'hunyuan-lite',
  interval: 2500,
});
addProvider({
  name: 'xfyun',
  baseUrl: 'https://spark-api-open.xf-yun.com/v1/chat/completions',
  key: process.env.XFYUN_API_KEY,
  model: process.env.XFYUN_MODEL || 'lite',
  interval: 2000,
});
addProvider({
  name: 'groq',
  baseUrl: 'https://api.groq.com/openai/v1/chat/completions',
  key: process.env.GROQ_API_KEY,
  model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
  interval: 2200,
});
addProvider({
  name: 'gemini',
  baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
  key: process.env.GEMINI_API_KEY,
  model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  interval: 4000,
});
addProvider({
  name: 'openrouter',
  baseUrl: 'https://openrouter.ai/api/v1/chat/completions',
  key: process.env.OPENROUTER_API_KEY,
  model: process.env.OPENROUTER_MODEL || 'deepseek/deepseek-chat-v3-0324:free',
  interval: 3500,
  extraHeaders: { 'HTTP-Referer': 'https://rorladream.app', 'X-Title': 'RorLaDream' },
});
addProvider({
  name: 'cerebras',
  baseUrl: 'https://api.cerebras.ai/v1/chat/completions',
  key: process.env.CEREBRAS_API_KEY,
  model: process.env.CEREBRAS_MODEL || 'llama-3.3-70b',
  interval: 2500,
});
addProvider({
  name: 'mistral',
  baseUrl: 'https://api.mistral.ai/v1/chat/completions',
  key: process.env.MISTRAL_API_KEY,
  model: process.env.MISTRAL_MODEL || 'mistral-small-latest',
  interval: 2500,
});
if (process.env.AI_BASE_URL && process.env.AI_KEY) {
  addProvider({
    name: 'custom',
    baseUrl: process.env.AI_BASE_URL,
    key: process.env.AI_KEY,
    model: process.env.AI_MODEL || 'gpt-4o-mini',
    interval: 2000,
  });
}
addProvider({
  name: 'pollinations',
  baseUrl: 'https://text.pollinations.ai/openai',
  key: process.env.POLLINATIONS_TOKEN || '',
  model: process.env.POLLINATIONS_MODEL || 'openai',
  interval: process.env.POLLINATIONS_TOKEN ? 2000 : 12000,
});
addProvider({
  name: 'pollinations-fast',
  baseUrl: 'https://text.pollinations.ai/openai',
  key: process.env.POLLINATIONS_TOKEN || '',
  model: 'openai-fast',
  interval: process.env.POLLINATIONS_TOKEN ? 2000 : 12000,
});

const cooldowns = new Map();
const lastCall = new Map();
let rr = 0;
const ANON_COOLDOWN = 6 * 60 * 1000;
const KEYED_COOLDOWN = 90 * 1000;

function configuredProviders() {
  return PROVIDERS.filter(p => p.key || p.name.startsWith('pollinations'));
}
function pickProvider() {
  const now = Date.now();
  const pool0 = configuredProviders();
  const healthy = pool0.filter(p => !cooldowns.get(p.name) || cooldowns.get(p.name) <= now);
  const pool = healthy.length ? healthy : [pool0[pool0.length - 1]];
  const p = pool[rr % pool.length];
  rr++;
  return p;
}

const queues = new Map();
function enqueue(name, interval, fn) {
  const prev = queues.get(name) || Promise.resolve();
  const next = prev.then(async () => {
    const last = lastCall.get(name) || 0;
    const wait = last + interval - Date.now();
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    lastCall.set(name, Date.now());
    return fn();
  });
  queues.set(name, next.catch(() => {}));
  return next;
}

async function chatTry(messages, opts = {}) {
  const order = [];
  const total = configuredProviders().length;
  for (let n = 0; n < total; n++) order.push(pickProvider());
  if (opts.model) order.unshift({ ...order[0], model: opts.model });

  let lastErr;
  for (const p of order) {
    const cd = cooldowns.get(p.name);
    if (cd && cd > Date.now() && !p.name.startsWith('pollinations')) continue;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await enqueue(p.name, p.interval || 2000, async () => {
          const headers = { 'Content-Type': 'application/json' };
          if (p.key) headers['Authorization'] = 'Bearer ' + p.key;
          if (p.extraHeaders) Object.assign(headers, p.extraHeaders);
          const body = {
            model: p.model,
            messages,
            temperature: opts.temperature ?? 0.9,
            ...(opts.maxTokens ? { max_tokens: opts.maxTokens } : {}),
          };
          if (p.baseUrl.includes('pollinations')) body.referrer = 'rorladream';
          const res = await fetch(p.baseUrl, {
            method: 'POST',
            headers,
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(opts.timeout || 150000),
          });
          if (!res.ok) {
            const e = new Error(p.name + ' HTTP ' + res.status);
            e.status = res.status;
            throw e;
          }
          const data = await res.json();
          const content = data?.choices?.[0]?.message?.content;
          if (typeof content === 'string' && content.trim()) return content;
          throw new Error(p.name + ' 空响应');
        });
      } catch (e) {
        lastErr = e;
        const st = e.status || 0;
        if (st === 429 || st === 402) {
          cooldowns.set(p.name, Date.now() + (p.key ? KEYED_COOLDOWN : ANON_COOLDOWN));
          break;
        }
        if (st >= 500 || st === 0) { await new Promise(r => setTimeout(r, 2000)); continue; }
        if (st === 401 || st === 403) { cooldowns.set(p.name, Date.now() + 30 * 60 * 1000); break; }
        await new Promise(r => setTimeout(r, 3000));
      }
    }
  }
  const err = new Error(lastErr ? lastErr.message : '所有 AI 供应商不可用');
  if (lastErr && lastErr.status) err.status = lastErr.status;
  throw err;
}

async function chat(messages, opts = {}) {
  for (let round = 0; round < 3; round++) {
    try {
      return await chatTry(messages, opts);
    } catch (e) {
      const st = e.status || 0;
      if ((st === 429 || st === 402) && round < 2) {
        await new Promise(r => setTimeout(r, 20000 + round * 20000));
        continue;
      }
      if (st === 429 || st === 402) {
        const err = new Error('AI 匿名额度暂时用完，请约 1 分钟后重试（或在设置中配置任意免费 API key 获得更高额度）');
        err.status = st;
        throw err;
      }
      throw e;
    }
  }
}

function extractJson(text, salvage = true) {
  if (!text) return null;
  let t = text.trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) t = fence[1].trim();
  const start = t.search(/[[{]/);
  if (start === -1) return null;
  const open = t[start];
  const close = open === '[' ? ']' : '}';
  let depth = 0, inStr = false, esc = false, end = -1;
  for (let i = start; i < t.length; i++) {
    const c = t[i];
    if (esc) { esc = false; continue; }
    if (c === '\\') { esc = true; continue; }
    if (c === '"') { inStr = !inStr; continue; }
    if (inStr) continue;
    if (c === open) depth++;
    else if (c === close) { depth--; if (depth === 0) { end = i; break; } }
  }
  if (end === -1) {
    if (!salvage) return null;
    const salv = salvageJson(t.slice(start));
    return salv ? extractJson(salv, false) : null;
  }
  const raw = t.slice(start, end + 1);
  try { return JSON.parse(raw); } catch {}
  try {
    let fixed = '';
    let inS = false, esc2 = false;
    for (const c of raw) {
      if (esc2) { fixed += c; esc2 = false; continue; }
      if (c === '\\') { fixed += c; esc2 = true; continue; }
      if (c === '"') { inS = !inS; fixed += c; continue; }
      if (inS && (c === '\n' || c === '\r' || c === '\t')) { fixed += c === '\t' ? '\\t' : ' '; continue; }
      fixed += c;
    }
    return JSON.parse(fixed);
  } catch {}
  try { return JSON.parse(raw.replace(/\uFF0C/g, ',').replace(/[“”]/g, '"')); } catch { return null; }
}

function salvageJson(raw) {
  const scan = (str) => {
    let inS = false, esc = false;
    const st = [];
    for (const c of str) {
      if (esc) { esc = false; continue; }
      if (c === '\\') { esc = true; continue; }
      if (c === '"') { inS = !inS; continue; }
      if (inS) continue;
      if (c === '{' || c === '[') st.push(c);
      else if (c === '}' || c === ']') st.pop();
    }
    return { inS, st };
  };
  const minCut = Math.max(0, raw.length - 240);
  for (let cut = raw.length; cut >= minCut; cut--) {
    let out = raw.slice(0, cut);
    let { inS, st } = scan(out);
    if (inS) out += '"';
    out = out.replace(/(?:,|:)?\s*$/, '');
    const rescan = scan(out);
    if (rescan.inS) continue;
    for (let i = rescan.st.length - 1; i >= 0; i--) out += rescan.st[i] === '{' ? '}' : ']';
    try { const v = JSON.parse(out); return JSON.stringify(v); } catch { continue; }
  }
  return null;
}

async function chatJson(messages, opts = {}) {
  for (let i = 0; i < 2; i++) {
    const text = await chat(messages, { ...opts, temperature: i === 0 ? (opts.temperature ?? 0.7) : 0.3 });
    const parsed = extractJson(text);
    if (parsed !== null) return parsed;
    console.error('[ai] json parse failed, len=' + (text || '').length + ' head=' + String(text || '').slice(0, 300).replace(/\n/g, ' '));
  }
  return null;
}

function imageUrl(prompt, opts = {}) {
  const p = encodeURIComponent((prompt || 'scene').slice(0, 600) + ', realistic photography style, detailed, cinematic lighting');
  const params = new URLSearchParams({
    width: String(opts.width || 1024),
    height: String(opts.height || 576),
    nologo: 'true',
    seed: String(opts.seed || Math.floor(Math.random() * 1e9)),
  });
  return IMAGE_ENDPOINT + p + '?' + params.toString();
}

module.exports = { chat, chatJson, imageUrl, extractJson, PROVIDERS };
