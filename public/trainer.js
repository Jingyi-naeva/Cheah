'use strict';
/* AI 训练师：从零创造、训练、导出自己的角色 AI */
const BT = { bots: [], cur: null, detail: null, busy: false };

const prevShowEmpty = showEmpty;
const prevShowChat = showChat;
const prevShowEditor = typeof showEditor === 'function' ? showEditor : null;

showEmpty = function () { prevShowEmpty(); $('#trainer-view').classList.add('hidden'); };
showChat = function () { prevShowChat(); $('#trainer-view').classList.add('hidden'); };
if (prevShowEditor) showEditor = function () { prevShowEditor(); $('#trainer-view').classList.add('hidden'); };

/* ---------- 侧栏 AI 列表 ---------- */
async function loadBots() {
  if (!S.user) return;
  try {
    const d = await api('GET', '/api/bots');
    BT.bots = d.bots;
  } catch { BT.bots = []; }
  renderBotList();
}

function renderBotList() {
  const box = $('#bot-list');
  box.innerHTML = '';
  for (const b of BT.bots) {
    const el = document.createElement('div');
    el.className = 'story-item' + (BT.cur && BT.cur.bot.id === b.id ? ' active' : '');
    el.innerHTML = `<div style="min-width:0"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(b.avatar)} ${esc(b.name)}</div>
      <div class="sub">🧠 ${b.training_count} ${t('trainUnit')}</div></div>`;
    el.onclick = () => { openBot(b.id); document.querySelector('.sidebar').classList.remove('open'); };
    box.appendChild(el);
  }
}

/* ---------- 打开训练师 ---------- */
function showTrainerView() {
  S.view = 'trainer';
  $('#empty-state').classList.add('hidden');
  $('#chat-view').classList.add('hidden');
  $('#editor-view').classList.add('hidden');
  $('#right-panel').classList.add('hidden');
  $('#trainer-view').classList.remove('hidden');
  document.querySelector('.sidebar').classList.remove('open');
}

async function openTrainer() {
  if (!S.user) return;
  await loadBots();
  showTrainerView();
  if (!BT.bots.length) return newBotModal();
  await openBot(BT.bots[0].id);
}

async function openBot(id) {
  try {
    BT.cur = await api('GET', `/api/bots/${id}`);
    showTrainerView();
    renderTrainer();
    renderBotList();
  } catch (e) { toast(e.message); }
}

function renderTrainer() {
  const b = BT.cur.bot;
  $('#trainer-title').textContent = `${b.avatar} ${b.name}`;
  $('#trainer-sub').textContent = `${t('trainerBrain')} 🧠 ${BT.cur.training.length} · ${b.language === 'en' ? 'EN' : '中文'}`;
  const box = $('#bot-messages');
  box.innerHTML = '';
  if (!BT.cur.messages.length && b.greeting) box.appendChild(botMsgEl({ role: 'bot', content: b.greeting }, false));
  for (const m of BT.cur.messages) box.appendChild(botMsgEl(m, true));
  box.scrollTop = box.scrollHeight;
  renderTrainingList();
}

function renderTrainingList() {
  const box = $('#training-list');
  box.innerHTML = '';
  $('#train-count').textContent = `(${BT.cur.training.length})`;
  if (!BT.cur.training.length) {
    box.innerHTML = `<div class="sub" style="padding:10px">${t('noTraining')}</div>`;
    return;
  }
  const labels = { qa: t('kindQa'), fact: t('kindFact'), style: t('kindStyle'), chat: t('kindChat') };
  for (const tr of BT.cur.training) {
    const el = document.createElement('div');
    el.className = 'train-item';
    el.innerHTML = `<div class="train-head"><span class="chip">${labels[tr.kind] || tr.kind}</span>
      ${tr.input ? `<span class="sub">${esc(tr.input).slice(0, 40)}</span>` : ''}</div>
      <div class="train-body">${esc(tr.output)}</div><button class="mini-btn train-del" title="${t('delete')}">✕</button>`;
    el.querySelector('.train-del').onclick = async () => {
      try { await api('DELETE', `/api/training/${tr.id}`); BT.cur.training = BT.cur.training.filter(x => x.id !== tr.id); renderTrainingList(); loadBots(); }
      catch (e) { toast(e.message); }
    };
    box.appendChild(el);
  }
}

function botMsgEl(m, canTeach) {
  const isBot = m.role === 'bot';
  const el = document.createElement('div');
  el.className = 'msg' + (isBot ? '' : ' user');
  el.innerHTML = `<div class="mbubble">${esc(m.content).replace(/\n/g, '<br>')}${isBot && canTeach ? ' <button class="mini-btn teach-this" style="margin-left:6px" title="' + t('teach') + '">🎓</button>' : ''}</div>`;
  const teachBtn = el.querySelector('.teach-this');
  if (teachBtn) teachBtn.onclick = () => {
    const msgs = BT.cur.messages;
    const idx = msgs.findIndex(x => x.id === m.id);
    const prevUser = idx > 0 ? msgs.slice(0, idx).reverse().find(x => x.role === 'user') : null;
    teachModal(prevUser ? prevUser.content : '', m.content);
  };
  return el;
}

/* ---------- 聊天 ---------- */
async function sendBot() {
  if (BT.busy || !BT.cur) return;
  const input = $('#bot-input');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  BT.busy = true;
  const box = $('#bot-messages');
  box.appendChild(botMsgEl({ id: Date.now() * -1, role: 'user', content: text }, false));
  const pending = document.createElement('div');
  pending.className = 'msg ai';
  pending.innerHTML = `<div class="bubble sub">${t('loading')}</div>`;
  box.appendChild(pending);
  box.scrollTop = box.scrollHeight;
  try {
    const d = await api('POST', `/api/bots/${BT.cur.bot.id}/chat`, { text });
    pending.remove();
    box.appendChild(botMsgEl({ id: Date.now() * -2, role: 'bot', content: d.reply }, true));
    BT.cur.messages.push({ id: Date.now() * -1, role: 'user', content: text }, { id: Date.now() * -2, role: 'bot', content: d.reply });
    if (d.learned) toast('🧠 ' + t('learnedToast'));
    box.scrollTop = box.scrollHeight;
    loadBots();
  } catch (e) {
    pending.remove();
    toast(e.message);
  }
  BT.busy = false;
}

/* ---------- 教学 ---------- */
function teachModal(input, output) {
  openModal(`<h3>🎓 ${t('teachTitle')}</h3>
    <p class="hint">${t('teachHint')}</p>
    <label>${t('teachKind')}
      <select id="teach-kind">
        <option value="qa">${t('kindQa')}</option>
        <option value="fact">${t('kindFact')}</option>
        <option value="style">${t('kindStyle')}</option>
      </select></label>
    <label>${t('teachInputLabel')}<input id="teach-input" value="${esc(input || '')}" placeholder="${t('teachInputPh')}"></label>
    <label>${t('teachOutputLabel')}<textarea id="teach-output" rows="3" placeholder="${t('teachOutputPh')}">${esc(output || '')}</textarea></label>
    <div class="modal-actions">
      <button class="btn" id="teach-cancel">${t('cancel')}</button>
      <button class="btn primary" id="teach-save">${t('teachSave')}</button>
    </div>`);
  const kindSel = $('#teach-kind');
  if (kindSel && input && output) kindSel.value = 'qa';
  $('#teach-cancel').onclick = closeModal;
  $('#teach-save').onclick = async () => {
    const kind = $('#teach-kind').value;
    const inp = $('#teach-input').value.trim();
    const out = $('#teach-output').value.trim();
    if (!out) return toast(t('teachOutputPh'));
    try {
      await api('POST', `/api/bots/${BT.cur.bot.id}/train`, { kind, input: kind === 'fact' ? '' : inp, output: out, weight: kind === 'qa' ? 8 : 5 });
      closeModal();
      toast('🎓 ' + t('taughtToast'));
      BT.cur = await api('GET', `/api/bots/${BT.cur.bot.id}`);
      renderTrainer(); loadBots();
    } catch (e) { toast(e.message); }
  };
}

/* ---------- 创建 / 设置 / 导入 / 导出 ---------- */
function newBotModal() {
  openModal(`<h3>🧬 ${t('newBotTitle')}</h3>
    <p class="hint">${t('newBotHint')}</p>
    <label>${t('botName')}<input id="nb-name" placeholder="${t('botNamePh')}"></label>
    <label>${t('avatar')}<input id="nb-avatar" value="🤖" maxlength="4"></label>
    <label>${t('personaLabel')}<textarea id="nb-persona" rows="3" placeholder="${t('personaPh')}"></textarea></label>
    <label>${t('toneLabel')}<input id="nb-tone" placeholder="${t('tonePh')}"></label>
    <label>${t('greetingLabel')}<input id="nb-greeting" placeholder="${t('greetingPh')}"></label>
    <label>${t('knowledgeLabel')}<textarea id="nb-knowledge" rows="2" placeholder="${t('knowledgePh')}"></textarea></label>
    <label>${t('language')}
      <select id="nb-lang"><option value="zh">中文</option><option value="en">English</option></select></label>
    <div class="modal-actions">
      <button class="btn" id="nb-import">${t('importBrain')}</button>
      <button class="btn" id="nb-cancel">${t('cancel')}</button>
      <button class="btn primary" id="nb-save">${t('create')}</button>
    </div>
    <input type="file" id="nb-file" accept=".json,application/json" class="hidden">`);
  $('#nb-cancel').onclick = closeModal;
  $('#nb-save').onclick = async () => {
    const name = $('#nb-name').value.trim();
    if (!name) return toast(t('botNamePh'));
    try {
      const d = await api('POST', '/api/bots', {
        name, avatar: $('#nb-avatar').value.trim() || '🤖',
        persona: $('#nb-persona').value, tone: $('#nb-tone').value,
        greeting: $('#nb-greeting').value, knowledge: $('#nb-knowledge').value,
        language: $('#nb-lang').value,
      });
      closeModal();
      toast('✨ ' + t('botCreated'));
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
      toast(`🧠 ${t('importOk')} (${d.imported})`);
      await loadBots();
      openBot(d.bot.id);
    } catch (err) { toast(err.message); }
  };
}

function botSettingsModal() {
  const b = BT.cur.bot;
  openModal(`<h3>⚙ ${t('settingsTitle')}</h3>
    <label>${t('botName')}<input id="bs-name" value="${esc(b.name)}"></label>
    <label>${t('avatar')}<input id="bs-avatar" value="${esc(b.avatar)}" maxlength="4"></label>
    <label>${t('personaLabel')}<textarea id="bs-persona" rows="3">${esc(b.persona)}</textarea></label>
    <label>${t('toneLabel')}<input id="bs-tone" value="${esc(b.tone)}"></label>
    <label>${t('greetingLabel')}<input id="bs-greeting" value="${esc(b.greeting)}"></label>
    <label>${t('knowledgeLabel')}<textarea id="bs-knowledge" rows="3">${esc(b.knowledge)}</textarea></label>
    <label>${t('language')}
      <select id="bs-lang"><option value="zh" ${b.language === 'zh' ? 'selected' : ''}>中文</option><option value="en" ${b.language === 'en' ? 'selected' : ''}>English</option></select></label>
    <label style="display:flex;align-items:center;gap:8px"><input type="checkbox" id="bs-learn" ${b.auto_learn ? 'checked' : ''}> ${t('autoLearn')}</label>
    <div class="modal-actions">
      <button class="btn danger" id="bs-del">${t('deleteBot')}</button>
      <button class="btn" id="bs-cancel">${t('cancel')}</button>
      <button class="btn primary" id="bs-save">${t('save')}</button>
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
      toast(t('saveOk'));
      BT.cur = await api('GET', `/api/bots/${b.id}`);
      renderTrainer(); loadBots();
    } catch (e) { toast(e.message); }
  };
  $('#bs-del').onclick = async () => {
    if (!confirm(t('deleteBotConfirm'))) return;
    try {
      await api('DELETE', `/api/bots/${b.id}`);
      closeModal();
      BT.cur = null;
      await loadBots();
      showEmpty();
    } catch (e) { toast(e.message); }
  };
}

/* ---------- 事件绑定 ---------- */
$('#empty-trainer-btn').onclick = () => openTrainer();
$('#new-bot-btn').onclick = () => { if (S.user) newBotModal(); };
$('#trainer-back').onclick = () => { showEmpty(); renderStoryList(); };
$('#bot-settings-btn').onclick = () => { if (BT.cur) botSettingsModal(); };
$('#bot-export-btn').onclick = () => { if (BT.cur) window.open(`/api/bots/${BT.cur.bot.id}/export`, '_blank'); };
$('#bot-teach-btn').onclick = () => { if (BT.cur) teachModal('', ''); };
$('#bot-clear-chat').onclick = async () => {
  if (!BT.cur || !confirm(t('clearChatConfirm'))) return;
  try { await api('DELETE', `/api/bots/${BT.cur.bot.id}/messages`); openBot(BT.cur.bot.id); }
  catch (e) { toast(e.message); }
};
$('#bot-send').onclick = sendBot;
$('#bot-input').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendBot(); }
});

if (typeof applyI18n === 'function') applyI18n();
if (S.user) loadBots();
