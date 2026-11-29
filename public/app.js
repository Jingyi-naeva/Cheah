'use strict';
/* AI 之家前端 */
const $ = sel => document.querySelector(sel);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const S = {
  user: null,
  bots: [],
  cur: null,        // { bot, training, messages }
  authMode: 'login',
  busy: false,
};

async function api(method, url, body) {
  const headers = { 'Content-Type': 'application/json' };
  const tok = localStorage.getItem('aih_token');
  if (tok) headers['Authorization'] = 'Bearer ' + tok;
  const res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && S.user) {
    localStorage.removeItem('aih_token');
    location.reload();
    throw new Error('登录已失效');
  }
  if (!res.ok) throw new Error(data.error || res.status);
  return data;
}

function toast(msg, ms = 2400) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), ms);
}

function openModal(html) {
  $('#modal-card').innerHTML = html;
  $('#modal-root').classList.remove('hidden');
}
function closeModal() { $('#modal-root').classList.add('hidden'); }
$('#modal-root').addEventListener('click', e => { if (e.target.id === 'modal-root') closeModal(); });

/* ---------- 认证 ---------- */
function setAuthMode(m) {
  S.authMode = m;
  $('#tab-login').classList.toggle('active', m === 'login');
  $('#tab-register').classList.toggle('active', m === 'register');
  $('#auth-submit').textContent = m === 'login' ? '登录' : '注册';
  $('#auth-error').textContent = '';
}
$('#tab-login').onclick = () => setAuthMode('login');
$('#tab-register').onclick = () => setAuthMode('register');
$('#auth-submit').onclick = async () => {
  try {
    const d = await api('POST', `/api/${S.authMode}`, { username: $('#auth-username').value.trim(), password: $('#auth-password').value });
    localStorage.setItem('aih_token', d.token);
    await boot(true);
  } catch (e) { $('#auth-error').textContent = e.message; }
};
$('#auth-password').addEventListener('keydown', e => { if (e.key === 'Enter') $('#auth-submit').click(); });
$('#logout-btn').onclick = async () => { localStorage.removeItem('aih_token'); try { await api('POST', '/api/logout'); } catch {} location.reload(); };

/* ---------- 启动 ---------- */
async function boot(afterAuth) {
  const me = await api('GET', '/api/me');
  if (!me.user) {
    $('#auth-screen').classList.remove('hidden');
    $('#app').classList.add('hidden');
    return;
  }
  S.user = me.user;
  $('#auth-screen').classList.add('hidden');
  $('#app').classList.remove('hidden');
  await loadBots();
  if (afterAuth && !S.bots.length) newBotModal();
}

/* ---------- 住户列表 ---------- */
async function loadBots() {
  try { S.bots = (await api('GET', '/api/bots')).bots; } catch { S.bots = []; }
  renderBotList();
}

function renderBotList() {
  const box = $('#bot-list');
  box.innerHTML = '';
  for (const b of S.bots) {
    const el = document.createElement('div');
    el.className = 'bot-item' + (S.cur && S.cur.bot.id === b.id ? ' active' : '');
    el.innerHTML = `<div class="bname">${esc(b.avatar)} ${esc(b.name)}</div><div class="bsub">🧠 ${b.training_count} 条训练</div>`;
    el.onclick = () => openBot(b.id);
    box.appendChild(el);
  }
}

/* ---------- 视图 ---------- */
async function openBot(id) {
  try {
    S.cur = await api('GET', `/api/bots/${id}`);
    $('#empty-state').classList.add('hidden');
    $('#chat-view').classList.remove('hidden');
    renderChat();
    renderBotList();
  } catch (e) { toast(e.message); }
}

function backHome() {
  S.cur = null;
  $('#chat-view').classList.add('hidden');
  $('#empty-state').classList.remove('hidden');
  renderBotList();
}

function renderChat() {
  const b = S.cur.bot;
  $('#bot-title').textContent = `${b.avatar} ${b.name}`;
  $('#bot-sub').textContent = `🧠 ${S.cur.training.length} 条训练 · ${b.language === 'en' ? 'EN' : '中文'}`;
  const box = $('#messages');
  box.innerHTML = '';
  if (!S.cur.messages.length && b.greeting) addMsg({ role: 'bot', content: b.greeting }, false);
  for (const m of S.cur.messages) addMsg(m, true);
  box.scrollTop = box.scrollHeight;
  renderTrainingList();
}

function renderTrainingList() {
  const box = $('#training-list');
  box.innerHTML = '';
  $('#train-count').textContent = `(${S.cur.training.length})`;
  if (!S.cur.training.length) {
    box.innerHTML = `<div class="sub" style="padding:10px">还没有训练数据，点右上角「＋教它」开始训练</div>`;
    return;
  }
  const labels = { qa: '问答示范', fact: '知识', style: '说话风格', chat: '聊天自学' };
  for (const tr of S.cur.training) {
    const el = document.createElement('div');
    el.className = 'train-item';
    el.innerHTML = `<div class="train-head"><span class="chip">${labels[tr.kind] || tr.kind}</span>
      ${tr.input ? `<span class="sub">${esc(tr.input).slice(0, 40)}</span>` : ''}</div>
      <div class="train-body">${esc(tr.output)}</div><button class="mini-btn train-del" title="删除">✕</button>`;
    el.querySelector('.train-del').onclick = async () => {
      try {
        await api('DELETE', `/api/training/${tr.id}`);
        S.cur.training = S.cur.training.filter(x => x.id !== tr.id);
        renderTrainingList(); loadBots();
      } catch (e) { toast(e.message); }
    };
    box.appendChild(el);
  }
}

function addMsg(m, canTeach) {
  const isBot = m.role === 'bot';
  const el = document.createElement('div');
  el.className = 'msg' + (isBot ? '' : ' user');
  el.innerHTML = `<div class="mbubble">${esc(m.content).replace(/\n/g, '<br>')}${isBot && canTeach ? ' <button class="mini-btn teach-this" style="margin-left:6px" title="教它">🎓</button>' : ''}</div>`;
  const teachBtn = el.querySelector('.teach-this');
  if (teachBtn) teachBtn.onclick = () => {
    const msgs = S.cur.messages;
    const idx = msgs.findIndex(x => x.id === m.id);
    const prevUser = idx > 0 ? msgs.slice(0, idx).reverse().find(x => x.role === 'user') : null;
    teachModal(prevUser ? prevUser.content : '', m.content);
  };
  $('#messages').appendChild(el);
  return el;
}

/* ---------- 聊天 ---------- */
async function send() {
  if (S.busy || !S.cur) return;
  const input = $('#chat-input');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  S.busy = true;
  const box = $('#messages');
  addMsg({ id: -1, role: 'user', content: text }, false);
  const pending = addMsg({ id: -2, role: 'bot', content: '…' }, false);
  box.scrollTop = box.scrollHeight;
  try {
    const d = await api('POST', `/api/bots/${S.cur.bot.id}/chat`, { text });
    pending.querySelector('.mbubble').textContent = d.reply;
    S.cur.messages.push({ id: -3, role: 'user', content: text }, { id: -4, role: 'bot', content: d.reply });
    if (d.learned) toast('🧠 它把这次对话记进训练库了');
    box.scrollTop = box.scrollHeight;
    loadBots();
  } catch (e) {
    pending.querySelector('.mbubble').textContent = '⚠ ' + e.message;
  }
  S.busy = false;
}

/* ---------- 教学 ---------- */
function teachModal(input, output) {
  openModal(`<h3>🎓 教你的 AI</h3>
    <p class="hint">告诉它「别人这么说时，它该怎么答」。教得越多，它越像你想要的样子</p>
    <label>教的类型
      <select id="teach-kind">
        <option value="qa">问答示范</option>
        <option value="fact">知识</option>
        <option value="style">说话风格</option>
      </select></label>
    <label>别人说什么（可空）<input id="teach-input" value="${esc(input || '')}" placeholder="例如：你今天心情怎么样？"></label>
    <label>它应该怎么答<textarea id="teach-output" rows="3" placeholder="写下你希望它的回答…">${esc(output || '')}</textarea></label>
    <div class="modal-actions">
      <button class="btn" id="teach-cancel">取消</button>
      <button class="btn primary" id="teach-save">学会了</button>
    </div>`);
  $('#teach-cancel').onclick = closeModal;
  $('#teach-save').onclick = async () => {
    const kind = $('#teach-kind').value;
    const inp = $('#teach-input').value.trim();
    const out = $('#teach-output').value.trim();
    if (!out) return toast('写下你希望它的回答…');
    try {
      await api('POST', `/api/bots/${S.cur.bot.id}/train`, { kind, input: kind === 'fact' ? '' : inp, output: out, weight: kind === 'qa' ? 8 : 5 });
      closeModal();
      toast('🎓 它学会了！下次会用上');
      S.cur = await api('GET', `/api/bots/${S.cur.bot.id}`);
      renderChat(); loadBots();
    } catch (e) { toast(e.message); }
  };
}

/* ---------- 创建 / 设置 / 导入 / 导出 ---------- */
function newBotModal() {
  openModal(`<h3>🧬 从零创造你的 AI</h3>
    <p class="hint">写下它的人格和背景，然后聊天中随时教它——它会记住你教的每一件事</p>
    <label>AI 名字<input id="nb-name" placeholder="例如：小星"></label>
    <label>头像（emoji）<input id="nb-avatar" value="🤖" maxlength="4"></label>
    <label>人格设定<textarea id="nb-persona" rows="3" placeholder="它是谁？性格、爱好、说话习惯…"></textarea></label>
    <label>说话方式<input id="nb-tone" placeholder="例如：温柔简短，喜欢用～"></label>
    <label>开场白<input id="nb-greeting" placeholder="它见到你说的第一句话"></label>
    <label>世界观/背景知识<textarea id="nb-knowledge" rows="2" placeholder="它的世界是什么样子？认识谁？"></textarea></label>
    <label>输出语言
      <select id="nb-lang"><option value="zh">中文</option><option value="en">English</option></select></label>
    <div class="modal-actions">
      <button class="btn" id="nb-import">🧠 导入大脑文件</button>
      <span class="spacer"></span>
      <button class="btn" id="nb-cancel">取消</button>
      <button class="btn primary" id="nb-save">创建</button>
    </div>
    <input type="file" id="nb-file" accept=".json,application/json" class="hidden">`);
  $('#nb-cancel').onclick = () => { closeModal(); if (!S.bots.length) backHome(); };
  $('#nb-save').onclick = async () => {
    const name = $('#nb-name').value.trim();
    if (!name) return toast('先给你的 AI 起个名字');
    try {
      const d = await api('POST', '/api/bots', {
        name, avatar: $('#nb-avatar').value.trim() || '🤖',
        persona: $('#nb-persona').value, tone: $('#nb-tone').value,
        greeting: $('#nb-greeting').value, knowledge: $('#nb-knowledge').value,
        language: $('#nb-lang').value,
      });
      closeModal();
      toast('✨ 你的 AI 诞生了！开始聊天和训练吧');
      await loadBots();
      openBot(d.bot.id);
    } catch (e) { toast(e.message); }
  };
  $('#nb-import').onclick = () => $('#nb-file').click();
  $('#nb-file').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const brain = JSON.parse(await file.text());
      const d = await api('POST', '/api/bots/import', { brain });
      closeModal();
      toast(`🧠 大脑导入成功（${d.imported} 条训练）`);
      await loadBots();
      openBot(d.bot.id);
    } catch (err) { toast(err.message); }
  };
}

function importModal() {
  openModal(`<h3>🧠 导入大脑文件</h3>
    <p class="hint">选择从任何网站导出的大脑文件（.json），它会带着全部记忆住进来</p>
    <input type="file" id="imp-file" accept=".json,application/json">
    <div class="modal-actions"><button class="btn" id="imp-cancel">取消</button></div>`);
  $('#imp-cancel').onclick = closeModal;
  $('#imp-file').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const brain = JSON.parse(await file.text());
      const d = await api('POST', '/api/bots/import', { brain });
      closeModal();
      toast(`🏠 ${d.bot.name} 住进来了！（${d.imported} 条训练）`);
      await loadBots();
      openBot(d.bot.id);
    } catch (err) { toast(err.message); }
  };
}

function botSettingsModal() {
  const b = S.cur.bot;
  openModal(`<h3>⚙ AI 设置</h3>
    <label>AI 名字<input id="bs-name" value="${esc(b.name)}"></label>
    <label>头像（emoji）<input id="bs-avatar" value="${esc(b.avatar)}" maxlength="4"></label>
    <label>人格设定<textarea id="bs-persona" rows="3">${esc(b.persona)}</textarea></label>
    <label>说话方式<input id="bs-tone" value="${esc(b.tone)}"></label>
    <label>开场白<input id="bs-greeting" value="${esc(b.greeting)}"></label>
    <label>世界观/背景知识<textarea id="bs-knowledge" rows="3">${esc(b.knowledge)}</textarea></label>
    <label>输出语言
      <select id="bs-lang"><option value="zh" ${b.language === 'zh' ? 'selected' : ''}>中文</option><option value="en" ${b.language === 'en' ? 'selected' : ''}>English</option></select></label>
    <label class="row"><input type="checkbox" id="bs-learn" ${b.auto_learn ? 'checked' : ''}> 自动从聊天中学习（每轮对话自动存入训练库）</label>
    <div class="modal-actions">
      <button class="btn danger" id="bs-del">删除这个 AI</button>
      <span class="spacer"></span>
      <button class="btn" id="bs-cancel">取消</button>
      <button class="btn primary" id="bs-save">保存</button>
    </div>`);
  $('#bs-cancel').onclick = closeModal;
  $('#bs-save').onclick = async () => {
    try {
      await api('PATCH', `/api/bots/${b.id}`, {
        name: $('#bs-name').value, avatar: $('#bs-avatar').value.trim() || '🤖',
        persona: $('#bs-persona').value, tone: $('#bs-tone').value,
        greeting: $('#bs-greeting').value, knowledge: $('#bs-knowledge').value,
        language: $('#bs-lang').value, auto_learn: $('#bs-learn').checked,
      });
      closeModal();
      toast('已保存');
      S.cur = await api('GET', `/api/bots/${b.id}`);
      renderChat(); loadBots();
    } catch (e) { toast(e.message); }
  };
  $('#bs-del').onclick = async () => {
    if (!confirm('确定删除这个 AI 和它的全部训练数据？不可恢复。')) return;
    try {
      await api('DELETE', `/api/bots/${b.id}`);
      closeModal();
      backHome();
      loadBots();
    } catch (e) { toast(e.message); }
  };
}

/* ---------- 事件绑定 ---------- */
$('#new-bot-btn').onclick = () => { if (S.user) newBotModal(); };
$('#import-btn').onclick = () => { if (S.user) importModal(); };
$('#empty-new-bot').onclick = () => { if (S.user) newBotModal(); };
$('#bot-settings-btn').onclick = () => { if (S.cur) botSettingsModal(); };
$('#bot-export-btn').onclick = () => { if (S.cur) window.open(`/api/bots/${S.cur.bot.id}/export`, '_blank'); };
$('#bot-teach-btn').onclick = () => { if (S.cur) teachModal('', ''); };
$('#bot-clear-chat').onclick = async () => {
  if (!S.cur || !confirm('只清空聊天记录，训练数据保留。确定？')) return;
  try { await api('DELETE', `/api/bots/${S.cur.bot.id}/messages`); openBot(S.cur.bot.id); }
  catch (e) { toast(e.message); }
};
$('#send-btn').onclick = send;
$('#chat-input').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
});

boot();
