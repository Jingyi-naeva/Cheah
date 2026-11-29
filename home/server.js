'use strict';
/* AI 之家（Bot Home）— 独立零依赖站点：上传大脑文件，让训练好的 AI 住进来聊天 */
const http = require('http');
const path = require('path');
const fs = require('fs');
const ai = require('../src/ai');

const PORT = process.env.PORT || 3200;
const PUBLIC_DIR = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

/* ---------- 速额限制 ---------- */
const buckets = new Map();
function rateLimit(ip, cost = 1) {
  const now = Date.now();
  let b = buckets.get(ip);
  if (!b) { b = { tokens: 15, last: now }; buckets.set(ip, b); }
  b.tokens = Math.min(15, b.tokens + ((now - b.last) / 1000) * 0.25);
  b.last = now;
  if (b.tokens < cost) return false;
  b.tokens -= cost;
  return true;
}

function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}
function readBody(req, limit = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('body too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch { resolve({}); } });
    req.on('error', reject);
  });
}

/* ---------- 大脑文件校验 ---------- */
function validateBrain(brain) {
  if (!brain || typeof brain !== 'object') return '文件不是有效的 JSON 对象';
  if (brain.format !== 'rorla-brain') return '不是 RorLaDream 大脑文件（缺少 format: rorla-brain）';
  if (!brain.bot || !String(brain.bot.name || '').trim()) return '大脑文件里没有 AI 名字';
  return null;
}

/* ---------- 提示词构建（与主站 src/trainer.js 同一套规则） ---------- */
function buildMessages(brain, history, userInput) {
  const b = brain.bot;
  const training = Array.isArray(brain.training) ? brain.training.slice() : [];
  training.sort((x, y) => (Number(y.weight) || 5) - (Number(x.weight) || 5));
  const facts = training.filter(t => t.kind === 'fact').slice(0, 12);
  const styles = training.filter(t => t.kind === 'style').slice(0, 5);
  const examples = training.filter(t => t.kind === 'qa' || t.kind === 'chat').slice(0, 10);
  const lines = [];
  lines.push(`你是「${b.name}」，一个由用户从零创造、从零训练出来的 AI 角色。`);
  if (b.persona) lines.push(`【你的人格设定】\n${b.persona}`);
  if (b.tone) lines.push(`【你的说话方式】\n${b.tone}`);
  if (b.knowledge) lines.push(`【你的世界观与背景知识】\n${b.knowledge}`);
  if (facts.length) lines.push(`【你被教会的知识】\n${facts.map(f => '- ' + f.output).join('\n')}`);
  if (examples.length) lines.push(`【你学过的问答示范（严格模仿这些回复的口吻和内容倾向）】\n${examples.map(e => `用户：${e.input || '（任意）'}\n${b.name}：${e.output}`).join('\n\n')}`);
  if (styles.length) lines.push(`【你的说话风格示范】\n${styles.map(s => '- ' + s.output).join('\n')}`);
  lines.push([
    '规则：',
    `1. 始终以「${b.name}」的身份用第一人称说话，绝不跳出角色。`,
    '2. 优先使用上面被教过的知识和问答示范来回答。',
    '3. 不要说自己是 AI、语言模型或助手。',
    b.greeting ? `4. 和用户初次交流时可以用这句开场：${b.greeting}` : '4. 回复自然、简洁（一般 1-6 句）。',
    `5. 用${b.language === 'en' ? '英文' : '中文'}回复。`,
  ].join('\n'));
  const messages = [{ role: 'system', content: lines.join('\n\n') }];
  for (const m of (history || []).slice(-30)) {
    if (m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string') {
      messages.push({ role: m.role, content: m.content.slice(0, 4000) });
    }
  }
  messages.push({ role: 'user', content: userInput });
  return messages;
}

function serveStatic(req, res) {
  let urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';
  const file = path.join(PUBLIC_DIR, path.normalize(urlPath).replace(/^(\.\.[\/\\])+/, ''));
  if (!file.startsWith(PUBLIC_DIR)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not Found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'x').split(',')[0].trim();
  try {
    const urlPath = (req.url || '/').split('?')[0];
    if (!urlPath.startsWith('/api/')) return serveStatic(req, res);
    if (!rateLimit(ip, 4)) return json(res, 429, { error: '请求太频繁，请稍后再试' });
    if (req.method !== 'POST' || urlPath !== '/api/chat') return json(res, 404, { error: '接口不存在' });
    const body = await readBody(req);
    const brain = body.brain || body;
    const err = validateBrain(brain);
    if (err) return json(res, 400, { error: err });
    const text = String(body.message || '').slice(0, 4000).trim();
    if (!text) return json(res, 400, { error: '说点什么吧' });
    const reply = await ai.chat(buildMessages(brain, body.history, text), {
      temperature: Math.max(0, Math.min(2, Number(brain.bot.temperature) || 0.9)),
    });
    json(res, 200, { reply: String(reply || '').trim().slice(0, 8000) });
  } catch (e) {
    console.error('[home error]', req.method, req.url, e.message);
    if (!res.headersSent) json(res, e.status ? 502 : 500, { error: e.message });
  }
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`Bot Home running at http://localhost:${PORT}`));
}
module.exports = { server };
