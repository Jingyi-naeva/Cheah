'use strict';
const { q, touchBot } = require('./db');

const KINDS = ['qa', 'fact', 'style', 'chat'];
const KIND_LABEL = { qa: '问答示范', fact: '知识', style: '说话风格', chat: '聊天自学' };

/* ---------- 相似度：字符二元组重合度（中英文通用，零依赖） ---------- */
function bigrams(s) {
  const t = String(s || '').toLowerCase().replace(/\s+/g, '');
  const out = new Set();
  for (let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2));
  return out;
}
function similarity(a, b) {
  const A = bigrams(a), B = bigrams(b);
  if (!A.size || !B.size) return 0;
  let hit = 0;
  for (const g of A) if (B.has(g)) hit++;
  return hit / Math.sqrt(A.size * B.size);
}

/* ---------- 检索：按相关度 + 权重挑选训练数据 ---------- */
function retrieveTraining(botId, userInput) {
  const rows = q.all(`SELECT kind, input, output, weight FROM bot_training WHERE bot_id = ? ORDER BY weight DESC, id DESC`, botId);
  const facts = rows.filter(r => r.kind === 'fact').slice(0, 12);
  const styles = rows.filter(r => r.kind === 'style').slice(0, 5);
  const qas = rows.filter(r => r.kind === 'qa' || r.kind === 'chat');
  const scored = qas
    .map(r => ({ r, s: r.input ? similarity(r.input, userInput) : 0 }))
    .sort((x, y) => (y.s * y.r.weight) - (x.s * x.r.weight));
  const top = scored.filter(x => x.s >= 0.06).slice(0, 8).map(x => x.r);
  const fallback = qas.slice(0, 3);
  const seen = new Set();
  const examples = [];
  for (const r of [...top, ...fallback]) {
    const key = (r.input || '') + '→' + r.output;
    if (seen.has(key)) continue;
    seen.add(key);
    examples.push(r);
    if (examples.length >= 10) break;
  }
  return { facts, styles, examples };
}

/* ---------- 提示词构建 ---------- */
function buildMessages(bot, history, userInput) {
  const { facts, styles, examples } = retrieveTraining(bot.id, userInput);
  const lines = [];
  lines.push(`你是「${bot.name}」，一个由用户从零创造、从零训练出来的 AI 角色。`);
  if (bot.persona) lines.push(`【你的人格设定】\n${bot.persona}`);
  if (bot.tone) lines.push(`【你的说话方式】\n${bot.tone}`);
  if (bot.knowledge) lines.push(`【你的世界观与背景知识】\n${bot.knowledge}`);
  if (facts.length) lines.push(`【你被教会的知识】\n${facts.map(f => '- ' + f.output).join('\n')}`);
  if (examples.length) lines.push(`【你学过的问答示范（严格模仿这些回复的口吻和内容倾向）】\n${examples.map(e => `用户：${e.input || '（任意）'}\n${bot.name}：${e.output}`).join('\n\n')}`);
  if (styles.length) lines.push(`【你的说话风格示范】\n${styles.map(s => '- ' + s.output).join('\n')}`);
  lines.push([
    '规则：',
    `1. 始终以「${bot.name}」的身份用第一人称说话，绝不跳出角色。`,
    '2. 优先使用上面被教过的知识和问答示范来回答。', 
    '3. 不要说自己是 AI、语言模型或助手。',
    bot.greeting ? `4. 和用户初次交流时可以用这句开场：${bot.greeting}` : '4. 回复自然、简洁（一般 1-6 句）。',
    `5. 用${bot.language === 'en' ? '英文' : '中文'}回复。`,
  ].join('\n'));
  const messages = [{ role: 'system', content: lines.join('\n\n') }];
  for (const m of history) messages.push({ role: m.role === 'bot' ? 'assistant' : 'user', content: m.content });
  messages.push({ role: 'user', content: userInput });
  return messages;
}

/* ---------- 大脑文件（模型文件）导出 / 导入 ---------- */
function exportBrain(bot) {
  return {
    format: 'rorla-brain',
    version: 1,
    exported_at: new Date().toISOString(),
    bot: {
      name: bot.name,
      avatar: bot.avatar,
      persona: bot.persona,
      tone: bot.tone,
      greeting: bot.greeting,
      knowledge: bot.knowledge,
      language: bot.language,
      temperature: bot.temperature,
      auto_learn: !!bot.auto_learn,
    },
    training: q.all(`SELECT kind, input, output, weight, created_at FROM bot_training WHERE bot_id = ? ORDER BY id`, bot.id),
  };
}

function validateBrain(brain) {
  if (!brain || typeof brain !== 'object') return '文件不是有效的 JSON 对象';
  if (brain.format !== 'rorla-brain') return '不是 RorLaDream 大脑文件（缺少 format: rorla-brain）';
  if (!brain.bot || !String(brain.bot.name || '').trim()) return '大脑文件里没有 AI 名字';
  if (brain.training && !Array.isArray(brain.training)) return '训练数据格式错误';
  return null;
}

function importBrain(userId, brain) {
  const err = validateBrain(brain);
  if (err) throw new Error(err);
  const b = brain.bot;
  const r = q.run(`INSERT INTO bots (user_id, name, avatar, persona, tone, greeting, knowledge, language, temperature, auto_learn, brain_version)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    userId, String(b.name).trim().slice(0, 60), String(b.avatar || '🤖').slice(0, 8),
    String(b.persona || '').slice(0, 4000), String(b.tone || '').slice(0, 2000),
    String(b.greeting || '').slice(0, 500), String(b.knowledge || '').slice(0, 8000),
    b.language === 'en' ? 'en' : 'zh', Math.max(0, Math.min(2, Number(b.temperature) || 0.9)),
    b.auto_learn === false ? 0 : 1, Number(brain.version) || 1);
  const bot = q.get(`SELECT * FROM bots WHERE id = ?`, Number(r.lastInsertRowid));
  let count = 0;
  for (const t of (brain.training || []).slice(0, 5000)) {
    if (!t || !KINDS.includes(t.kind) || !String(t.output || '').trim()) continue;
    q.run(`INSERT INTO bot_training (bot_id, kind, input, output, weight) VALUES (?,?,?,?,?)`,
      bot.id, t.kind, String(t.input || '').slice(0, 2000), String(t.output).slice(0, 4000), Math.max(1, Math.min(10, Number(t.weight) || 5)));
    count++;
  }
  return { bot, count };
}

function botStats(botId) {
  const row = q.get(`SELECT COUNT(*) AS n FROM bot_training WHERE bot_id = ?`, botId);
  return { trainingCount: row ? row.n : 0 };
}

module.exports = { KINDS, KIND_LABEL, similarity, retrieveTraining, buildMessages, exportBrain, validateBrain, importBrain, botStats, touchBot };
