'use strict';

const TEXT_ENDPOINT = 'https://text.pollinations.ai/openai';
const IMAGE_ENDPOINT = 'https://image.pollinations.ai/prompt/';

const CUSTOM_BASE = process.env.AI_BASE_URL || '';
const CUSTOM_KEY = process.env.AI_KEY || '';
const CUSTOM_MODEL = process.env.AI_MODEL || '';

const MIN_INTERVAL = CUSTOM_KEY ? 0 : Number(process.env.AI_MIN_INTERVAL || 12000);
let chain = Promise.resolve();
let lastCall = 0;

function enqueue(fn) {
  chain = chain.then(async () => {
    const wait = lastCall + MIN_INTERVAL - Date.now();
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    lastCall = Date.now();
    return fn();
  });
  return chain;
}

async function chat(messages, opts = {}) {
  const model = opts.model || CUSTOM_MODEL || 'openai';
  const body = {
    model,
    messages,
    referrer: 'rorladream',
    temperature: opts.temperature ?? 0.9,
    ...(opts.maxTokens ? { max_tokens: opts.maxTokens } : {}),
  };
  const url = CUSTOM_BASE || TEXT_ENDPOINT;
  const headers = { 'Content-Type': 'application/json' };
  if (CUSTOM_KEY) headers['Authorization'] = 'Bearer ' + CUSTOM_KEY;
  const models = [model, model === 'openai' ? 'openai-fast' : 'openai'];

  return enqueue(async () => {
    let lastErr;
    for (let attempt = 0; attempt < 3; attempt++) {
      body.model = models[Math.min(attempt, models.length - 1)];
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(opts.timeout || 150000),
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content === 'string' && content.trim()) return content;
        throw new Error('empty response');
      } catch (e) {
        lastErr = e;
        await new Promise(r => setTimeout(r, CUSTOM_KEY ? 1500 * (attempt + 1) : 18000));
      }
    }
    throw lastErr;
  });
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
    return extractJson(salvageJson(t.slice(start)), false);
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
  let inS = false, esc = false;
  const stack = [];
  let lastSafe = -1;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (esc) { esc = false; continue; }
    if (c === '\\') { esc = true; continue; }
    if (c === '"') { inS = !inS; if (!inS) lastSafe = i; continue; }
    if (inS) continue;
    if (c === '{' || c === '[') { stack.push(c); lastSafe = i; }
    else if (c === '}' || c === ']') { stack.pop(); lastSafe = i; }
    else if (!/\s/.test(c)) lastSafe = -1;
  }
  let out = raw.slice(0, lastSafe >= 0 ? lastSafe + 1 : raw.length);
  if (inS) out += '"';
  out = out.replace(/[,:\s]+$/, '');
  const reOpen = [];
  let s2 = false, e2 = false;
  for (const c of out) {
    if (e2) { e2 = false; continue; }
    if (c === '\\') { e2 = true; continue; }
    if (c === '"') s2 = !s2;
    else if (!s2 && (c === '{' || c === '[')) reOpen.push(c);
    else if (!s2 && (c === '}' || c === ']')) reOpen.pop();
  }
  while (reOpen.length) out += reOpen.pop() === '{' ? '}' : ']';
  return out;
}

async function chatJson(messages, opts = {}) {
  for (let i = 0; i < 2; i++) {
    const text = await chat(messages, { ...opts, temperature: i === 0 ? (opts.temperature ?? 0.7) : 0.3 });
    const parsed = extractJson(text);
    if (parsed !== null) return parsed;
    console.error('[ai] json parse failed, len=' + (text||'').length + ' head=' + String(text||'').slice(0, 300).replace(/\n/g, ' '));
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

module.exports = { chat, chatJson, imageUrl, extractJson };
