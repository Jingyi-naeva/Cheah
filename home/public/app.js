'use strict';
/* AI 之家前端：大脑文件存放在浏览器 localStorage，聊天走 /api/chat */
const $ = sel => document.querySelector(sel);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const HOME = {
  brains: JSON.parse(localStorage.getItem('home_brains') || '{}'),
  cur: null,
  chats: JSON.parse(localStorage.getItem('home_chats') || '{}'),
  busy: false,
};

function saveHome() {
  localStorage.setItem('home_brains', JSON.stringify(HOME.brains));
  localStorage.setItem('home_chats', JSON.stringify(HOME.chats));
}
function keyOf(brain) { return (brain.bot.name || 'bot') + '#' + (brain.imported_at || brain.exported_at || ''); }

function toast(msg, ms = 2400) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), ms);
}

/* ---------- 住户列表 ---------- */
function renderList() {
  const box = $('#brain-list');
  box.innerHTML = '';
  for (const [key, brain] of Object.entries(HOME.brains)) {
    const el = document.createElement('div');
    el.className = 'brain-item' + (HOME.cur === key ? ' active' : '');
    el.innerHTML = `<span>${esc(brain.bot.avatar || '🤖')}</span><span style="overflow:hidden;text-overflow:ellipsis">${esc(brain.bot.name)}</span>`;
    el.onclick = () => openBrain(key);
    box.appendChild(el);
  }
}

function openBrain(key) {
  HOME.cur = key;
  const brain = HOME.brains[key];
  $('#home-empty').classList.add('hidden');
  $('#home-chat').classList.remove('hidden');
  $('#bot-title').textContent = `${brain.bot.avatar || '🤖'} ${brain.bot.name}`;
  const n = (brain.training || []).length;
  $('#bot-sub').textContent = `🧠 ${n} 条训练 · ${brain.bot.language === 'en' ? 'EN' : '中文'}`;
  renderChat();
  renderList();
}

function renderChat() {
  const box = $('#home-messages');
  box.innerHTML = '';
  const brain = HOME.brains[HOME.cur];
  const chat = HOME.chats[HOME.cur] || [];
  if (!chat.length && brain.bot.greeting) addMsg('assistant', brain.bot.greeting);
  for (const m of chat) addMsg(m.role, m.content);
  box.scrollTop = box.scrollHeight;
}

function addMsg(role, content) {
  const el = document.createElement('div');
  el.className = 'msg' + (role === 'user' ? ' user' : '');
  el.innerHTML = `<div class="mbubble">${esc(content)}</div>`;
  $('#home-messages').appendChild(el);
  return el;
}

/* ---------- 聊天 ---------- */
async function send() {
  if (HOME.busy || !HOME.cur) return;
  const input = $('#home-input');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  HOME.busy = true;
  const box = $('#home-messages');
  addMsg('user', text);
  const pending = addMsg('assistant', '…');
  box.scrollTop = box.scrollHeight;
  const brain = HOME.brains[HOME.cur];
  const chat = HOME.chats[HOME.cur] = HOME.chats[HOME.cur] || [];
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brain,
        message: text,
        history: chat.slice(-30),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || res.status);
    pending.querySelector('.mbubble').textContent = data.reply;
    chat.push({ role: 'user', content: text }, { role: 'assistant', content: data.reply });
    saveHome();
    box.scrollTop = box.scrollHeight;
  } catch (e) {
    pending.querySelector('.mbubble').textContent = '⚠ ' + e.message;
  }
  HOME.busy = false;
}

/* ---------- 入住 / 搬走 ---------- */
function openImport() {
  $('#import-error').textContent = '';
  $('#brain-file').value = '';
  $('#modal-root').classList.remove('hidden');
}
function closeImport() { $('#modal-root').classList.add('hidden'); }

async function importBrainFile(file) {
  try {
    const brain = JSON.parse(await file.text());
    if (!brain || brain.format !== 'rorla-brain' || !brain.bot || !brain.bot.name) {
      throw new Error('不是有效的 RorLaDream 大脑文件');
    }
    const key = keyOf(brain);
    HOME.brains[key] = brain;
    if (!HOME.chats[key]) HOME.chats[key] = [];
    saveHome();
    closeImport();
    toast(`🏠 ${brain.bot.name} 住进来了！`);
    openBrain(key);
  } catch (e) {
    $('#import-error').textContent = e.message;
  }
}

function evict() {
  if (!HOME.cur) return;
  const brain = HOME.brains[HOME.cur];
  if (!confirm(`让 ${brain.bot.name} 搬走？（聊天记录删除，主站导出的大脑文件还在，随时可以再住回来）`)) return;
  delete HOME.brains[HOME.cur];
  delete HOME.chats[HOME.cur];
  saveHome();
  HOME.cur = null;
  $('#home-chat').classList.add('hidden');
  $('#home-empty').classList.remove('hidden');
  renderList();
}

function downloadBrain() {
  if (!HOME.cur) return;
  const brain = HOME.brains[HOME.cur];
  const blob = new Blob([JSON.stringify(brain, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${brain.bot.name}-brain.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ---------- 事件 ---------- */
$('#add-brain-btn').onclick = openImport;
$('#empty-add-brain').onclick = openImport;
$('#import-cancel').onclick = closeImport;
$('#modal-root').addEventListener('click', e => { if (e.target.id === 'modal-root') closeImport(); });
$('#brain-file').onchange = e => { const f = e.target.files[0]; if (f) importBrainFile(f); };
$('#home-send').onclick = send;
$('#home-input').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
});
$('#evict-btn').onclick = evict;
$('#download-brain').onclick = downloadBrain;

renderList();
const keys = Object.keys(HOME.brains);
if (keys.length) openBrain(keys[0]);
