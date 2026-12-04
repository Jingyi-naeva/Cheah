'use strict';
/* RorLaDream frontend */

const S = {
  user: null,
  stories: [],
  cur: null,          // current story full state
  view: 'empty',
  mentions: new Set(),
  speakers: new Set(),
  abort: null,
  curChapter: null,
  paneTab: 'chars',
  editingMem: null,
};

const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];

function saveToken(tok) {
  if (tok) localStorage.setItem('rls_token', tok);
}
async function api(method, url, body, extra = null) {
  const headers = { 'Content-Type': 'application/json' };
  const tok = localStorage.getItem('rls_token');
  if (tok) headers['Authorization'] = 'Bearer ' + tok;
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  if (extra) Object.assign(opts, extra);
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    localStorage.removeItem('rls_token');
    $('#auth-screen').classList.remove('hidden');
    $('#app').classList.add('hidden');
    throw new Error(data.error || '登录已失效，请重新登录');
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
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function openModal(html) {
  $('#modal-card').innerHTML = html;
  $('#modal-root').classList.remove('hidden');
}
function closeModal() { $('#modal-root').classList.add('hidden'); }
$('#modal-root').addEventListener('click', e => { if (e.target.id === 'modal-root') closeModal(); });

/* ================= Auth ================= */
let authMode = 'login';
$('#tab-login').onclick = () => setAuthMode('login');
$('#tab-register').onclick = () => setAuthMode('register');
function setAuthMode(m) {
  authMode = m;
  $('#tab-login').classList.toggle('active', m === 'login');
  $('#tab-register').classList.toggle('active', m === 'register');
  $('#auth-submit').textContent = m === 'login' ? t('login') : t('register');
}
$('#auth-submit').onclick = async () => {
  const btn = $('#auth-submit');
  btn.disabled = true;
  $('#auth-error').textContent = '';
  try {
    const d = await api('POST', `/api/${authMode}`, { username: $('#auth-username').value.trim(), password: $('#auth-password').value });
    saveToken(d.token);
    await boot();
  } catch (e) { $('#auth-error').textContent = e.message; }
  btn.disabled = false;
};
$('#auth-password').addEventListener('keydown', e => { if (e.key === 'Enter') $('#auth-submit').click(); });
$('#logout-btn').onclick = async () => { localStorage.removeItem('rls_token'); try { await api('POST', '/api/logout'); } catch {} location.reload(); };

/* ================= Boot ================= */
async function boot() {
  const me = await api('GET', '/api/me');
  if (!me.user) { $('#auth-screen').classList.remove('hidden'); $('#app').classList.add('hidden'); return; }
  S.user = me.user;
  $('#auth-screen').classList.add('hidden');
  $('#app').classList.remove('hidden');
  await loadStories();
  showEmpty();
}

async function loadStories() {
  const d = await api('GET', '/api/stories');
  S.stories = d.stories;
  renderStoryList();
}

function showEmpty() {
  S.cur = null;
  S.view = 'empty';
  $('#empty-state').classList.remove('hidden');
  $('#chat-view').classList.add('hidden');
  $('#editor-view').classList.add('hidden');
  $('#dm-view').classList.add('hidden');
  $('#right-panel').classList.add('hidden');
  document.querySelector('.sidebar').classList.remove('open');
}

/* ================= Story list / sidebar ================= */
function renderStoryList() {
  const kw = ($('#story-search').value || '').toLowerCase();
  const box = $('#story-list');
  box.innerHTML = '';
  for (const st of S.stories.filter(s => !kw || s.title.toLowerCase().includes(kw) || (s.theme || '').toLowerCase().includes(kw))) {
    const el = document.createElement('div');
    el.className = 'story-item' + (S.cur && S.cur.story.id === st.id ? ' active' : '');
    el.innerHTML = `<div style="min-width:0"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(st.title)}</div>
      <div class="sub">${st.era === 'ancient' ? '🏛古代' : '🏙现代'} ${esc(cleanCountry(st.country))} · ${st.turn_count} 轮</div></div>`;
    el.onclick = () => { openStory(st.id); document.querySelector('.sidebar').classList.remove('open'); };
    box.appendChild(el);
  }
  renderHome();
}

function cleanCountry(c) {
  const s = String(c || '').trim();
  if (!s) return '';
  if (s.length > 20) return '';
  if (/[（(）)]/.test(s)) return '';
  if (/(记得|要求|必须|不要|规则|指令|要有|尽量|设定|故事|角色|出现|随机)/.test(s)) return '';
  return s;
}

function storySynopsis(raw) {
  let s = String(raw || '');
  s = s.split(/故事开始[:：]?/)[0];
  s = s.replace(/[（(][^）)]*[）)]/g, ' ');
  const directive = /(记得|要求|必须|不要|规则|指令|要有|尽量|设定)/;
  s = s.split('\n').filter(l => { const t = l.trim(); return t && !t.startsWith('*') && !t.startsWith('～') && !directive.test(t); }).join(' ');
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

function renderHome() {
  const box = $('#home-stories');
  if (!box) return;
  if (!S.stories.length) { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="home-label">${t('continueStory')}</div><div class="home-grid">` +
    S.stories.map(st => `<div class="home-card" data-id="${st.id}">
      <div class="hc-title">${st.era === 'ancient' ? '🏛' : '🌆'} ${esc(st.title)}</div>
      <div class="hc-sub">${esc(cleanCountry(st.country))} · ${st.turn_count} ${t('roundsUnit')}</div>
      ${(st.theme || '') && storySynopsis(st.theme) ? `<div class="hc-desc">${esc(storySynopsis(st.theme).slice(0, 90))}${storySynopsis(st.theme).length > 90 ? '…' : ''}</div>` : ''}
    </div>`).join('') + `</div>`;
  box.querySelectorAll('.home-card').forEach(el => el.onclick = () => openStory(Number(el.dataset.id)));
}
$('#story-search').oninput = renderStoryList;
$('#new-story-btn').onclick = () => newStoryModal();
$('#empty-new-story').onclick = () => newStoryModal();
$('#add-char-btn').onclick = () => { if (S.cur) addCharModal(); };
$('#ai-cast-btn').onclick = async () => {
  if (!S.cur) return;
  toast('✨ AI 正在设计新角色…');
  try {
    const d = await api('POST', `/api/stories/${S.cur.story.id}/ai-cast`, { count: 3 });
    toast(`已添加 ${d.characters.length} 个新角色`);
    S.cur.characters = d.characters.concat(S.cur.characters);
    renderCharList();
  } catch (e) { toast('失败：' + e.message); }
};
$('#char-search').oninput = renderCharList;

function newStoryModal() {
  openModal(`
    <h3>🌙 ${t('startStory')}</h3>
    <p class="hint">${t('openingHint')}</p>
    <input id="ns-title" placeholder="故事标题（可留空让 AI 起）">
    <textarea id="ns-theme" rows="3" placeholder="${t('theme')}：例如「赛博都市中，一个失忆侦探寻找自己的过去」"></textarea>
    <textarea id="ns-instr" rows="2" placeholder="${t('instructions')}（可选）：告诉系统哪些细节必须遵守、哪些不能做"></textarea>
    <div class="form-grid">
      <label>${t('era')}
        <select id="ns-era"><option value="modern">${t('modern')}</option><option value="ancient">${t('ancient')}</option></select></label>
      <label>${t('country')}<input id="ns-country" placeholder="如：中国 / 日本 / 法国（可空）"></label>
      <label>${t('language')}
        <select id="ns-lang"><option value="zh">中文</option><option value="en">English</option></select></label>
      <label>${t('castCount')}
        <select id="ns-castn">${[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => `<option${n === 3 ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
    </div>
    <label><input type="checkbox" id="ns-autocast" checked> ${t('autoCast')}</label>
    <label><input type="checkbox" id="ns-nsfw"> ${t('nsfw')}</label>
    <label id="ns-nsfw-conflict-wrap" class="hidden"><input type="checkbox" id="ns-nsfw-confirm"> ${t('nsfwConfirm')}</label>
    <div class="modal-actions">
      <button class="btn" onclick="closeModal()">${t('cancel')}</button>
      <button id="ns-go" class="btn primary">${t('startStory')}</button>
    </div>`);
  $('#ns-nsfw').onchange = () => $('#ns-nsfw-conflict-wrap').classList.toggle('hidden', !$('#ns-nsfw').checked);
  $('#ns-go').onclick = async () => {
    const btn = $('#ns-go');
    btn.disabled = true; btn.textContent = '⏳ ' + t('bootstrapping');
    try {
      const d = await api('POST', '/api/stories', {
        title: $('#ns-title').value, theme: $('#ns-theme').value,
        instructions: $('#ns-instr').value, era: $('#ns-era').value,
        country: $('#ns-country').value, language: $('#ns-lang').value,
        nsfw: $('#ns-nsfw').checked && $('#ns-nsfw-confirm').checked,
      });
      closeModal();
      await loadStories();
      await openStory(d.story.id);
      if ($('#ns-theme').value.trim()) {
        toast(t('bootstrapping'), 8000);
        const bd = await api('POST', `/api/stories/${d.story.id}/bootstrap`, {
          theme: $('#ns-theme').value, instructions: $('#ns-instr').value,
          era: $('#ns-era').value, country: $('#ns-country').value,
          autoCast: $('#ns-autocast').checked, castCount: Number($('#ns-castn').value),
        });
        S.cur = bd.state;
        renderChat(); renderCharList(); renderPanel();
        toast('✅ 故事已开局！');
      }
    } catch (e) { toast('失败：' + e.message); $('#ns-go').disabled = false; $('#ns-go').textContent = t('startStory'); }
  };
}

/* ================= Open story ================= */
$('#back-btn').onclick = () => { showEmpty(); renderStoryList(); };
$('#panel-toggle').onclick = () => $('#right-panel').classList.toggle('hidden');
$('#panel-close').onclick = () => $('#right-panel').classList.add('hidden');
$('#editor-btn').onclick = () => { if (S.cur) showEditor(); };
$('#editor-back').onclick = () => { showChat(); refreshStory(); };
$('#mem-btn').onclick = () => { S.paneTab = 'mem'; $$('.ptab').forEach(b => b.classList.toggle('active', b.dataset.panetab === 'mem')); $('#right-panel').classList.remove('hidden'); renderPanel(); };

async function openStory(id) {
  try {
    S.cur = await api('GET', `/api/stories/${id}`);
    showChat();
    renderChat(); renderCharList(); renderPanel();
  } catch (e) { toast(e.message); }
}
function showChat() {
  S.view = 'chat';
  $('#empty-state').classList.add('hidden');
  $('#editor-view').classList.add('hidden');
  $('#dm-view').classList.add('hidden');
  $('#chat-view').classList.remove('hidden');
}
async function refreshStory() {
  if (!S.cur) return;
  S.cur = await api('GET', `/api/stories/${S.cur.story.id}`);
  renderChat(); renderCharList(); renderPanel();
}

/* ================= Chat render ================= */
function msgTypeTag(m) {
  const map = { dialogue: t('dialogue'), action: t('action'), narration: t('narration'), system: t('system'), image: t('image') };
  return `<span class="mtype-tag ${m.msg_type}">${map[m.msg_type] || ''}</span>`;
}
function renderChat() {
  if (!S.cur) return;
  const st = S.cur.story;
  $('#chat-title').textContent = st.title;
  $('#chat-scene').textContent = `📍${st.current_location || '？'} · 🕐${st.world_time || '？'}${st.current_scene ? ' · ' + st.current_scene : ''}`;
  const box = $('#messages');
  box.innerHTML = '';
  for (const m of S.cur.messages) box.appendChild(renderMsg(m));
  const lastChar = S.cur.characters.find(c => c.id === (S.cur.messages[S.cur.messages.length - 1] || {}).sender_id);
  box.scrollTop = box.scrollHeight;
}
function renderMsg(m) {
  const el = document.createElement('div');
  const isUser = m.sender_type === 'user';
  const char = S.cur.characters.find(c => c.id === m.sender_id);
  el.className = `msg ${m.sender_type} ${m.msg_type}`;
  const avatar = m.sender_type === 'system' ? '⚙️'
    : m.sender_type === 'user' ? '🧑‍🚀'
    : (char ? char.avatar : '🎭');
  const name = isUser ? t('user') : (m.sender_name || '系统');
  const color = char ? char.color : '#4f8cff';
  el.innerHTML = `
    <div class="mavatar" style="border-color:${color}55">${esc(avatar)}</div>
    <div class="mbubble">
      <div class="mname">${esc(name)} ${msgTypeTag(m)}</div>
      ${m.image_url ? `<img src="${esc(m.image_url)}" loading="lazy" alt="">` : ''}
      ${m.image_url ? '' : esc(m.content).replace(/\n/g, '<br>')}
      <button class="mdel" title="${t('deleteMsg')}">🗑</button>
    </div>`;
  el.querySelector('.mdel').onclick = async () => {
    try { await api('DELETE', `/api/messages/${m.id}`); await refreshStory(); } catch (e) { toast(e.message); }
  };
  return el;
}

/* ================= Send / continue / stop ================= */
$('#send-btn').onclick = send;
$('#chat-input').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
});
$('#stop-btn').onclick = () => { if (S.abort) { S.abort.abort(); S.abort = null; setBusy(false); toast('已停止'); } };
$('#continue-btn').onclick = () => runRequest('/continue', {});
$('#image-btn').onclick = () => { $('#image-modal').classList.remove('hidden'); $('#image-prompt').value = ''; };
$('#image-cancel').onclick = () => $('#image-modal').classList.add('hidden');
$('#image-ok').onclick = async () => {
  const prompt = $('#image-prompt').value.trim();
  if (!prompt) return;
  $('#image-modal').classList.add('hidden');
  toast('🖼 正在生成图片…', 6000);
  try {
    await api('POST', `/api/stories/${S.cur.story.id}/image`, { prompt });
    await refreshStory();
  } catch (e) { toast(e.message); }
};
$('#mention-btn').onclick = () => renderMentionBar(true);

/* ================= 查资料（维基百科 / 新闻 / 文学 / 心理，免费无 key） ================= */
S.researchDomain = '';
$('#research-btn').onclick = () => {
  if (!S.cur) return;
  $('#research-modal').classList.remove('hidden');
  $('#research-query').value = '';
  $('#research-results').innerHTML = '';
};
$('#research-close').onclick = () => $('#research-modal').classList.add('hidden');
$$('#research-domains .chip').forEach(chip => chip.onclick = () => {
  S.researchDomain = chip.dataset.domain;
  $$('#research-domains .chip').forEach(c => c.classList.toggle('active', c === chip));
});
$('#research-go').onclick = doResearch;
$('#research-query').addEventListener('keydown', e => { if (e.key === 'Enter') doResearch(); });

async function doResearch() {
  const query = $('#research-query').value.trim();
  if (!query || !S.cur) return;
  $('#research-results').innerHTML = `<div class="hint">🔎 ${t('loading')}</div>`;
  try {
    const r = await api('POST', `/api/stories/${S.cur.story.id}/research`, { query, domain: S.researchDomain || undefined });
    if (!r.results || !r.results.length) {
      $('#research-results').innerHTML = `<div class="hint">${r.error || t('noResults')}</div>`;
      return;
    }
    const tag = { news: '📰', literature: '📖', psychology: '🧠', wiki: '📚', civilization: '🏛', philosophy: '🤔', science: '🔬', geography: '🗺', food: '🍜', film: '🎬', fashion: '👗', mystery: '🔍' };
    $('#research-results').innerHTML = r.results.map(x => `
      <div class="ref-item">
        <div class="ref-title">${tag[x.domain] || '📚'} <a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a></div>
        <div class="ref-body">${esc(x.intro || x.snippet).slice(0, 260)}${(x.intro || x.snippet || '').length > 260 ? '…' : ''}</div>
        <div class="ref-src">${t('source')}: ${esc(x.url)}${x.source ? ' · ' + esc(x.source) : ''}${x.date ? ' · ' + esc(x.date) : ''}</div>
        <div class="hint">✅ ${t('savedRef')}</div>
      </div>`).join('');
    await refreshStory();
  } catch (e) { $('#research-results').innerHTML = `<div class="hint">${esc(e.message)}</div>`; }
}

function setBusy(b) {
  $('#send-btn').disabled = b;
  $('#continue-btn').disabled = b;
  $('#stop-btn').classList.toggle('hidden', !b);
  if (b) {
    const tp = document.createElement('div');
    tp.className = 'typing'; tp.id = 'typing-indicator';
    tp.textContent = '✍️ ' + t('loading');
    $('#messages').appendChild(tp);
    $('#messages').scrollTop = $('#messages').scrollHeight;
  } else { const tp = $('#typing-indicator'); if (tp) tp.remove(); }
}

async function send() {
  const text = $('#chat-input').value.trim();
  if (!text || !S.cur) return;
  $('#chat-input').value = '';
  await runRequest('/chat', { text, mode: $('#mode-select').value, mentions: [...S.mentions] });
}

async function runRequest(path, body) {
  if (!S.cur || S.abort) return;
  setBusy(true);
  S.abort = new AbortController();
  try {
    const lastRoundSpeakers = S.cur.messages.filter(m => m.sender_type === 'character').slice(-3).map(m => m.sender_id);
    const d = await api('POST', `/api/stories/${S.cur.story.id}${path}`, { ...body, lastRoundSpeakers });
    S.cur = d.state;
    renderChat(); renderCharList(); renderPanel();
  } catch (e) {
    if (e.name === 'AbortError') { /* aborted */ }
    else toast(e.message);
  }
  S.abort = null;
  setBusy(false);
}

/* ================= Mention / speakers bar ================= */
function renderMentionBar(toggle) {
  const bar = $('#mention-bar');
  if (!S.cur) return;
  const actives = S.cur.characters.filter(c => c.status === 'active');
  if (toggle && !bar.classList.contains('hidden')) { bar.classList.add('hidden'); return; }
  bar.classList.remove('hidden');
  bar.innerHTML = actives.map(c =>
    `<span class="mention-chip ${S.mentions.has(c.id) ? 'sel' : ''}" data-cid="${c.id}">${esc(c.avatar)} ${esc(c.name)}</span>`).join('') +
    `<span class="mention-chip" data-cid="all">📢 ${t('everyone')}</span>`;
  bar.querySelectorAll('.mention-chip').forEach(chip => chip.onclick = () => {
    const cid = chip.dataset.cid;
    if (cid === 'all') { S.mentions = new Set(actives.map(c => c.id)); }
    else S.mentions.has(+cid) ? S.mentions.delete(+cid) : S.mentions.add(+cid);
    renderMentionBar(false);
  });
}

/* ================= Char list ================= */
function renderCharList() {
  if (!S.cur) return;
  const kw = ($('#char-search').value || '').toLowerCase();
  const box = $('#char-list');
  box.innerHTML = '';
  for (const c of S.cur.characters.filter(c => !kw || c.name.toLowerCase().includes(kw))) {
    let p = {}; try { p = JSON.parse(c.persona || '{}'); } catch {}
    const el = document.createElement('div');
    el.className = 'char-item' + (c.favorited ? ' is-fav' : '');
    el.innerHTML = `
      <span class="avatar-sm">${esc(c.avatar)}</span>
      <div class="cmeta"><div class="cname">${esc(c.name)} ${c.is_npc ? `<span class="ctag">· ${t('npcNote')}</span>` : ''}</div>
        <div class="ctag">${esc(p.core || c.archetype || '')}</div></div>
      <div class="char-actions">
        <button class="cact dm" title="${t('dmOpen')}">💬</button>
        <button class="cact fav ${c.favorited ? 'on' : ''}" title="${t('favAdd')}">${c.favorited ? '⭐' : '☆'}</button>
        <button class="cact tag ${c.tagged ? 'on' : ''}" title="${t('tagAdd')}">🏷</button>
        <span class="cstatus ${c.status === 'active' ? 'on' : 'off'}" title="${c.status === 'active' ? t('active') : t('left')}"></span>
      </div>`;
    el.querySelector('.cact.dm').onclick = e => { e.stopPropagation(); openDm(c); };
    el.querySelector('.cact.fav').onclick = e => { e.stopPropagation(); toggleCharFlag(c, 'favorited'); };
    el.querySelector('.cact.tag').onclick = e => { e.stopPropagation(); toggleCharFlag(c, 'tagged'); };
    el.onclick = () => charDetailModal(c);
    box.appendChild(el);
  }
}

/* ================= DM（收藏角色私聊） ================= */
S.dmChar = null;
S.dmAbort = null;

async function toggleCharFlag(c, field) {
  try {
    const d = await api('PATCH', `/api/characters/${c.id}`, { [field]: !c[field] });
    const updated = d.character;
    const i = S.cur.characters.findIndex(x => x.id === c.id);
    if (i >= 0) S.cur.characters[i] = updated;
    if (S.dmChar && S.dmChar.id === c.id) { S.dmChar = updated; renderDmHead(); }
    renderCharList();
    toast(field === 'favorited' ? (updated.favorited ? '⭐ ' + t('favOn') : t('favOff')) : (updated.tagged ? '🏷 ' + t('tagOn') : t('tagOff')));
  } catch (e) { toast(e.message); }
}

function openDm(c) {
  S.dmChar = c;
  S.view = 'dm';
  $('#empty-state').classList.add('hidden');
  $('#chat-view').classList.add('hidden');
  $('#editor-view').classList.add('hidden');
  $('#right-panel').classList.add('hidden');
  $('#dm-view').classList.remove('hidden');
  renderDmHead();
  $('#dm-messages').innerHTML = '';
  loadDm();
}

function closeDm() {
  if (S.dmAbort) { S.dmAbort.abort(); S.dmAbort = null; dmBusy(false); }
  S.dmChar = null;
  S.view = 'chat';
  $('#dm-view').classList.add('hidden');
  if (S.cur) $('#chat-view').classList.remove('hidden');
  else $('#empty-state').classList.remove('hidden');
}

function renderDmHead() {
  const c = S.dmChar;
  if (!c) return;
  $('#dm-title').textContent = `${c.avatar} ${t('dmWith')} ${c.name}`;
  $('#dm-sub').textContent = (c.favorited ? '⭐ ' : '') + (c.tagged ? t('tagRemember') : t('tagForget'));
  $('#dm-fav').textContent = c.favorited ? '⭐' : '☆';
  $('#dm-tag').style.opacity = c.tagged ? '1' : '0.45';
}

async function loadDm() {
  const c = S.dmChar;
  if (!c) return;
  try {
    const d = await api('GET', `/api/stories/${S.cur.story.id}/dm/${c.id}`);
    if (S.dmChar !== c) return;
    const box = $('#dm-messages');
    box.innerHTML = '';
    if (!d.messages.length) box.innerHTML = `<div class="dm-empty">${t('dmEmpty')}</div>`;
    else for (const m of d.messages) box.appendChild(renderDmMsg(m));
    box.scrollTop = box.scrollHeight;
  } catch (e) { toast(e.message); }
}

function renderDmMsg(m) {
  const isUser = m.sender_type === 'user';
  const el = document.createElement('div');
  el.className = `msg ${isUser ? 'user dialogue' : 'character dialogue'}`;
  const color = S.dmChar.color || '#4f8cff';
  el.innerHTML = `
    <div class="mavatar" style="border-color:${color}55">${isUser ? '🧑‍🚀' : esc(S.dmChar.avatar)}</div>
    <div class="mbubble">
      <div class="mname">${isUser ? t('user') : esc(S.dmChar.name)}</div>
      ${esc(m.content).replace(/\n/g, '<br>')}
    </div>`;
  return el;
}

function dmBusy(b) {
  $('#dm-send').classList.toggle('hidden', b);
  $('#dm-stop').classList.toggle('hidden', !b);
}

async function dmSend() {
  const c = S.dmChar;
  if (!c || S.dmAbort) return;
  const input = $('#dm-input');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  dmBusy(true);
  const box = $('#dm-messages');
  const empty = box.querySelector('.dm-empty');
  if (empty) empty.remove();
  box.appendChild(renderDmMsg({ sender_type: 'user', content: text }));
  box.scrollTop = box.scrollHeight;
  S.dmAbort = new AbortController();
  try {
    const d = await api('POST', `/api/stories/${S.cur.story.id}/dm/${c.id}`, { content: text }, { signal: S.dmAbort.signal });
    box.appendChild(renderDmMsg({ sender_type: 'char', content: d.reply }));
    box.scrollTop = box.scrollHeight;
  } catch (e) {
    box.appendChild(renderDmMsg({ sender_type: 'char', content: '（' + e.message + '）' }));
    box.scrollTop = box.scrollHeight;
  } finally {
    S.dmAbort = null;
    dmBusy(false);
  }
}

$('#dm-back').onclick = closeDm;
$('#dm-send').onclick = dmSend;
$('#dm-input').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); dmSend(); } });
$('#dm-stop').onclick = () => { if (S.dmAbort) { S.dmAbort.abort(); S.dmAbort = null; dmBusy(false); } };
$('#dm-fav').onclick = () => { if (S.dmChar) toggleCharFlag(S.dmChar, 'favorited'); };
$('#dm-tag').onclick = () => { if (S.dmChar) toggleCharFlag(S.dmChar, 'tagged'); };
$('#dm-clear').onclick = async () => {
  if (!S.dmChar || !confirm(t('dmClearConfirm'))) return;
  try {
    await api('DELETE', `/api/stories/${S.cur.story.id}/dm/${S.dmChar.id}`);
    await loadDm();
    toast(t('dmCleared'));
  } catch (e) { toast(e.message); }
};

function charDetailModal(c) {
  let p = {}; try { p = JSON.parse(c.persona || '{}'); } catch {}
  openModal(`
    <h3>${esc(c.avatar)} ${esc(c.name)} <span class="ctag">${c.status === 'active' ? t('active') : t('left')}</span></h3>
    <div class="panel-sec" style="margin-top:10px">
      <div class="stat-line"><span>${t('mood')}</span><b>${esc(c.mood)} ${c.mood_score}/100</b></div>
      <div class="bar"><i style="width:${c.mood_score}%"></i></div>
      <div class="stat-line"><span>${t('energy')}</span><b>${c.energy}</b></div>
      <div class="bar"><i style="width:${c.energy}%"></i></div>
      <div class="stat-line"><span>${t('health')}</span><b>${c.health}</b></div>
      <div class="bar"><i style="width:${c.health}%"></i></div>
      <div class="stat-line"><span>🍽</span><b>${c.hunger}</b></div>
      <div class="stat-line"><span>${t('luck')}</span><b>${esc(c.luck)}</b></div>
      <div class="stat-line"><span>${t('location')}</span><b>${esc(c.location || '—')}</b></div>
      <div class="stat-line"><span>${t('origin')}</span><b>${esc(p.origin || '—')}</b></div>
      <div class="stat-line"><span>${t('goals')}</span><b style="text-align:right">${esc(p.goal_long || '')}${p.goal_now ? ' → ' + esc(p.goal_now) : ''}</b></div>
      <div class="stat-line"><span>${t('personality')}</span><b style="text-align:right">${esc(p.core || '')}</b></div>
      <div class="stat-line"><span>${t('speechStyle')}</span><b style="text-align:right">${esc(p.speech || '')}</b></div>
      ${p.secret ? `<div class="stat-line"><span>🔒 ${t('secret')}</span></div><div class="tl-item">${esc(p.secret)}</div>` : ''}
    </div>
    <div class="modal-actions">
      <button class="btn danger" id="cd-del">${t('delete')}</button>
      <button class="btn" id="cd-edit">${t('edit')}</button>
      <button class="btn primary" id="cd-close">${t('close')}</button>
    </div>`);
  $('#cd-close').onclick = closeModal;
  $('#cd-del').onclick = async () => {
    await api('DELETE', `/api/characters/${c.id}`);
    closeModal(); refreshStory();
  };
  $('#cd-edit').onclick = () => addCharModal(c);
}

function addCharModal(existing) {
  const c = existing || {};
  let p = {}; try { p = JSON.parse(c.persona || '{}'); } catch {}
  const f = (id, label, val = '', ph = '') => `<input id="${id}" placeholder="${esc(label + (ph ? '：' + ph : ''))}" value="${esc(val)}">`;
  openModal(`
    <h3>${existing ? t('edit') : t('addChar')}</h3>
    <div class="form-grid">
      ${f('nc-name', t('charName'), c.name || '', '必填')}
      ${f('nc-avatar', t('avatar') + '(emoji)', c.avatar || '🎭')}
      <div class="full">${f('nc-core', t('personality'), p.core || '', '冷静沉稳 / 热情冲动…')}</div>
      <div class="full">${f('nc-traits', '性格维度', p.traits || '', '内向-外向 / 理性-感性…')}</div>
      <div class="full">${f('nc-speech', t('speechStyle'), p.speech || '', '文绉绉 / 粗犷 / 爱用反问…')}</div>
      <div class="full">${f('nc-goal_long', '长期目标', p.goal_long || '')}</div>
      <div class="full">${f('nc-goal_now', '当前目标', p.goal_now || '')}</div>
      <div class="full">${f('nc-secret', t('secret'), p.secret || '', '只有本人知道')}</div>
      <div class="full">${f('nc-origin', t('origin'), p.origin || '', '国家/城市')}</div>
      <div class="full">${f('nc-fears', '恐惧', p.fears || '')}</div>
      <div class="full">${f('nc-proactivity', '主动倾向', p.proactivity || '中', '低/中/高')}</div>
    </div>
    <label><input type="checkbox" id="nc-npc" ${c.is_npc ? 'checked' : ''}> ${t('isNpc')}（无人互动时会自行离开）</label>
    <div class="modal-actions">
      <button class="btn" onclick="closeModal()">${t('cancel')}</button>
      <button id="nc-save" class="btn primary">${t('save')}</button>
    </div>`);
  $('#nc-save').onclick = async () => {
    const body = {
      name: $('#nc-name').value.trim(), avatar: $('#nc-avatar').value.trim() || '🎭',
      is_npc: $('#nc-npc').checked,
      persona: {
        core: $('#nc-core').value, traits: $('#nc-traits').value, speech: $('#nc-speech').value,
        goal_long: $('#nc-goal_long').value, goal_now: $('#nc-goal_now').value,
        secret: $('#nc-secret').value, origin: $('#nc-origin').value,
        fears: $('#nc-fears').value, proactivity: $('#nc-proactivity').value,
        knows_secrets_of: p.knows_secrets_of || [],
      },
    };
    try {
      if (existing) { await api('PATCH', `/api/characters/${existing.id}`, body); }
      else { await api('POST', `/api/stories/${S.cur.story.id}/characters`, body); }
      closeModal(); refreshStory(); toast(t('saveOk'));
    } catch (e) { toast(e.message); }
  };
}

/* ================= Right panel ================= */
$$('.ptab').forEach(b => b.onclick = () => {
  S.paneTab = b.dataset.panetab;
  $$('.ptab').forEach(x => x.classList.toggle('active', x === b));
  renderPanel();
});

function renderPanel() {
  const box = $('#panel-body');
  if (!S.cur) { box.innerHTML = ''; return; }
  const st = S.cur.story;
  if (S.paneTab === 'chars') {
    box.innerHTML = S.cur.characters.map(c => {
      let p = {}; try { p = JSON.parse(c.persona || '{}'); } catch {}
      return `<div class="panel-sec">
        <div class="stat-line"><span>${esc(c.avatar)} <b>${esc(c.name)}</b> ${c.is_npc ? '·' + t('npcNote') : ''}</span><b>${c.status === 'active' ? '🟢' + t('active') : '⚪' + t('left')}</b></div>
        <div class="stat-line"><span>${t('mood')}</span><b>${esc(c.mood)} ${c.mood_score}</b></div>
        <div class="bar"><i style="width:${c.mood_score}%"></i></div>
        <div class="stat-line"><span>${t('location')}</span><b>${esc(c.location || st.current_location || '—')}</b></div>
        <div class="stat-line"><span>${t('goals')}</span><b style="text-align:right">${esc(p.goal_now || p.goal_long || '—')}</b></div>
      </div>`;
    }).join('') + `<div class="panel-sec"><h4>${t('world')}</h4>
      <div class="stat-line"><span>${t('time')}</span><b>${esc(st.world_time || '—')}</b></div>
      <div class="stat-line"><span>${t('location')}</span><b>${esc(st.current_location || '—')}</b></div>
      ${S.cur.world.map(w => `<div class="stat-line"><span>${esc(w.key)}</span><b style="text-align:right">${esc(w.value)}</b></div>`).join('')}
    </div>`;
  } else if (S.paneTab === 'relations') {
    box.innerHTML = S.cur.relationships.map(r =>
      `<div class="rel-row"><b>${esc(r.a_name)}</b> ↔ <b>${esc(r.b_name)}</b> · ${esc(r.label)}
        <div class="bar"><i style="width:${r.trust}%;background:linear-gradient(90deg,#3b82f6,#34d399)"></i></div>
        <div class="stat-line"><span>信任 ${r.trust} · 好感 ${r.affection}</span></div>
        ${r.history ? `<div class="stat-line">${esc(r.history)}</div>` : ''}</div>`).join('') || `<p class="hint">还没有人物关系</p>`;
  } else if (S.paneTab === 'timeline') {
    box.innerHTML = `<div class="panel-sec"><h4>${t('timeline')}</h4>${S.cur.timeline.map(e =>
      `<div class="tl-item"><b>${esc(e.world_time || '')} @${esc(e.location || '')}</b><br>${esc(e.description)}${e.cause ? `<br><i>起因：${esc(e.cause)}</i>` : ''}</div>`).join('')}</div>
      <div class="panel-sec"><h4>${t('quests')}</h4>${S.cur.quests.map(qs =>
      `<div class="q-item"><b>${esc(qs.title)}</b> <span class="qst">${qs.status === 'done' ? '✅' : '⏳'}</span><br>${esc(qs.detail)}</div>`).join('')}</div>
      <div class="panel-sec"><h4>${t('items')}</h4>${S.cur.items.map(i =>
      `<div class="q-item">🎁 <b>${esc(i.name)}</b> — ${esc(i.detail || i.location || '')}</div>`).join('')}</div>`;
  } else if (S.paneTab === 'mem') {
    box.innerHTML = `
      <input id="mem-search" class="side-search" placeholder="${t('searchMem')}">
      <button id="mem-wipe" class="btn danger" style="width:100%;margin-bottom:10px">🗑 ${t('clearMem')}</button>
      <div id="mem-list">${S.cur.memories.map(m =>
      `<div class="mem-item" data-id="${m.id}"><span class="mk">${esc(m.kind)}</span><span class="mimp">${'★'.repeat(Math.ceil((m.importance || 5) / 2))}</span>
        <div class="mcontent">${esc(m.content)}</div>
        <div class="mtools"><button class="mini-btn" data-act="edit">✏️</button><button class="mini-btn" data-act="del">🗑</button></div></div>`).join('') || `<p class="hint">${t('noMem')}</p>`}</div>`;
    $('#mem-search').oninput = async e => {
      const d = await api('GET', `/api/stories/${S.cur.story.id}/memories?q=${encodeURIComponent(e.target.value)}`);
      box.querySelector('#mem-list').innerHTML = d.memories.map(m =>
        `<div class="mem-item" data-id="${m.id}"><span class="mk">${esc(m.kind)}</span><span class="mimp">${'★'.repeat(Math.ceil((m.importance || 5) / 2))}</span><div>${esc(m.content)}</div>
         <div class="mtools"><button class="mini-btn" data-act="edit">✏️</button><button class="mini-btn" data-act="del">🗑</button></div></div>`).join('');
      bindMemTools();
    };
    bindMemTools();
    $('#mem-wipe').onclick = async () => {
      if (!confirm(t('clearMemConfirm'))) return;
      await api('POST', `/api/stories/${S.cur.story.id}/wipe`, {});
      toast('🧹 已清除全部记忆与角色');
      await refreshStory();
    };
  } else if (S.paneTab === 'settings') {
    box.innerHTML = `
      <div class="panel-sec"><h4>${t('settings')}</h4>
        <label style="margin-bottom:8px">${t('era')}<select id="set-era"><option value="modern" ${st.era === 'modern' ? 'selected' : ''}>${t('modern')}</option><option value="ancient" ${st.era === 'ancient' ? 'selected' : ''}>${t('ancient')}</option></select></label>
        <label style="margin-bottom:8px">${t('country')}<input id="set-country" value="${esc(cleanCountry(st.country))}" placeholder="如：中国 / 日本 / 法国（可空）"></label>
        <label style="margin-bottom:8px">${t('instructions')}<textarea id="set-instr" rows="3">${esc(st.instructions || '')}</textarea></label>
        <label style="margin-bottom:8px">${t('encounter')}: <span id="enc-v">${st.encounter_rate}</span>%<input id="set-enc" type="range" min="0" max="100" value="${st.encounter_rate}" style="width:100%"></label>
        <label style="margin-bottom:8px">${t('maxAi')}: <span id="maxai-v">${st.max_ai_per_round}</span><input id="set-maxai" type="range" min="1" max="12" value="${st.max_ai_per_round}" style="width:100%"></label>
        <label style="margin-bottom:8px">${t('nsfw')}<input type="checkbox" id="set-nsfw" ${st.nsfw ? 'checked' : ''}></label>
        <label style="margin-bottom:8px">${t('language')}<select id="set-lang"><option value="zh" ${st.language === 'zh' ? 'selected' : ''}>中文</option><option value="en" ${st.language === 'en' ? 'selected' : ''}>English</option></select></label>
        <label style="margin-bottom:8px">${t('autoResearch')}<input type="checkbox" id="set-autoresearch" ${(S.cur.world.find(w => w.key === 'auto_research') || {}).value !== '0' ? 'checked' : ''}></label>
        <button id="set-save" class="btn primary" style="width:100%">${t('save')}</button>
      </div>
      <div class="panel-sec"><h4>危险操作</h4>
        <button id="set-wipe" class="btn danger" style="width:100%;margin-bottom:8px">🔄 ${t('wipe')}</button>
        <button id="set-del" class="btn danger" style="width:100%">🗑 ${t('deleteChat')}</button>
      </div>`;
    $('#set-enc').oninput = e => $('#enc-v').textContent = e.target.value;
    $('#set-maxai').oninput = e => $('#maxai-v').textContent = e.target.value;
    $('#set-save').onclick = async () => {
      await api('PATCH', `/api/stories/${S.cur.story.id}`, {
        era: $('#set-era').value, country: $('#set-country').value, instructions: $('#set-instr').value,
        encounter_rate: Number($('#set-enc').value), max_ai_per_round: Number($('#set-maxai').value),
        nsfw: $('#set-nsfw').checked, mature_confirmed: $('#set-nsfw').checked, language: $('#set-lang').value,
      });
      await api('PATCH', `/api/stories/${S.cur.story.id}/autoresearch`, { on: $('#set-autoresearch').checked });
      toast(t('saveOk')); refreshStory();
    };
    $('#set-wipe').onclick = async () => {
      if (!confirm(t('wipeConfirm'))) return;
      await api('POST', `/api/stories/${S.cur.story.id}/wipe`, {});
      toast('🔄 已重置'); refreshStory();
    };
    $('#set-del').onclick = async () => {
      if (!confirm(t('deleteStoryConfirm'))) return;
      await api('DELETE', `/api/stories/${S.cur.story.id}`);
      showEmpty(); loadStories();
    };
  }
}
function bindMemTools() {
  $$('#panel-body .mem-item').forEach(item => {
    const id = item.dataset.id;
    item.querySelector('[data-act="del"]').onclick = async () => {
      await api('DELETE', `/api/memories/${id}`); refreshStory();
    };
    item.querySelector('[data-act="edit"]').onclick = () => {
      const content = item.querySelector('.mcontent').textContent;
      item.querySelector('.mtools').outerHTML = `<div class="mtools"><textarea rows="2">${esc(content)}</textarea><button class="mini-btn" data-act="save">💾</button></div>`;
      item.querySelector('[data-act="save"]').onclick = async () => {
        await api('PATCH', `/api/memories/${id}`, { content: item.querySelector('textarea').value });
        toast(t('saveOk')); refreshStory();
      };
    };
  });
}

/* ================= Editor ================= */
function showEditor() {
  S.view = 'editor';
  $('#chat-view').classList.add('hidden');
  $('#editor-view').classList.remove('hidden');
  renderChapters();
}
async function renderChapters() {
  const d = await api('GET', `/api/stories/${S.cur.story.id}`);
  S.cur.chapters = d.chapters;
  const list = $('#chapter-list');
  list.innerHTML = S.cur.chapters.map(ch =>
    `<div class="chapter-item ${S.curChapter === ch.id ? 'active' : ''}" data-id="${ch.id}">${esc(ch.title)}</div>`).join('') ||
    `<p class="hint">还没有章节，点右上角「＋章节」</p>`;
  list.querySelectorAll('.chapter-item').forEach(el => el.onclick = () => loadChapter(+el.dataset.id));
  if (!S.curChapter && S.cur.chapters.length) loadChapter(S.cur.chapters[0].id);
}
async function loadChapter(id) {
  S.curChapter = id;
  const d = await api('GET', `/api/chapters/${id}`);
  $('#chapter-title').value = d.chapter.title;
  $('#chapter-content').value = d.chapter.content;
  renderChapters();
}
$('#new-chapter-btn').onclick = async () => {
  const d = await api('POST', `/api/stories/${S.cur.story.id}/chapters`, {});
  S.curChapter = d.chapter.id;
  $('#chapter-title').value = d.chapter.title;
  $('#chapter-content').value = '';
  renderChapters();
};
$('#save-chapter-btn').onclick = async () => {
  if (!S.curChapter) return;
  await api('PATCH', `/api/chapters/${S.curChapter}`, { title: $('#chapter-title').value, content: $('#chapter-content').value });
  toast(t('saveOk')); renderChapters();
};
$('#del-chapter-btn').onclick = async () => {
  if (!S.curChapter || !confirm('删除本章？')) return;
  await api('DELETE', `/api/chapters/${S.curChapter}`);
  S.curChapter = null;
  $('#chapter-content').value = ''; $('#chapter-title').value = '';
  renderChapters();
};
$('#ai-append-btn').onclick = () => chapterAI({ append: true });
$('#ai-rewrite-btn').onclick = () => chapterAI({ append: false, replace: true });
async function chapterAI(opts) {
  if (!S.curChapter) return toast('先创建章节');
  const btn = opts.append ? $('#ai-append-btn') : $('#ai-rewrite-btn');
  btn.disabled = true; btn.textContent = '⏳ 写作中（可能需要1-2分钟）…';
  try {
    if (opts.replace) await api('PATCH', `/api/chapters/${S.curChapter}`, { content: '' });
    await api('PATCH', `/api/chapters/${S.curChapter}`, { title: $('#chapter-title').value, content: $('#chapter-content').value });
    const d = await api('POST', `/api/chapters/${S.curChapter}/generate`, {
      instruction: $('#chapter-instruction').value, length: 'long', append: true,
    });
    $('#chapter-content').value = d.chapter.content;
    toast('✅ 章节已生成');
  } catch (e) { toast(e.message); }
  btn.disabled = false; btn.textContent = opts.append ? 'AI 续写' : 'AI 重写本章';
}
$('#chapter-content').addEventListener('mouseup', updateSelTools);
$('#chapter-content').addEventListener('keyup', updateSelTools);
function updateSelTools() {
  const ta = $('#chapter-content');
  $('#sel-tools').classList.toggle('hidden', ta.selectionStart === ta.selectionEnd);
}
$$('#sel-tools [data-sel]').forEach(b => b.onclick = async () => {
  const ta = $('#chapter-content');
  const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
  if (!sel) return;
  toast('✍️ 处理中…');
  try {
    const d = await api('POST', `/api/chapters/${S.curChapter}/polish`, { action: b.dataset.sel, selection: sel });
    ta.setRangeText(d.text, ta.selectionStart, ta.selectionEnd, 'end');
  } catch (e) { toast(e.message); }
});
$('#export-txt').onclick = () => exportStory('txt');
$('#export-md').onclick = () => exportStory('md');
function exportStory(fmt) {
  window.open(`/api/stories/${S.cur.story.id}/export?fmt=${fmt}`, '_blank');
}

/* ================= i18n & misc ================= */
function applyI18n() {
  $$('[data-i18n]').forEach(el => el.textContent = t(el.dataset.i18n));
  $('#chat-input').placeholder = t('enterMsg');
  $('#lang-btn').textContent = LANG === 'zh' ? 'EN' : '中';
  document.title = `${t('appName')} — ${t('tagline')}`;
}
$('#lang-btn').onclick = () => { setLang(LANG === 'zh' ? 'en' : 'zh'); applyI18n(); };

/* mobile: hamburger opens sidebar */
$('#panel-toggle').addEventListener('dblclick', () => document.querySelector('.sidebar').classList.toggle('open'));
document.addEventListener('click', e => {
  if (e.target.closest('.chat-head') && e.target.id === 'panel-toggle') return;
});
/* story menu button on mobile toggles sidebar */
$('#story-menu-btn').onclick = () => document.querySelector('.sidebar').classList.toggle('open');

window.addEventListener('resize', () => {
  if (window.innerWidth > 900) { $('#right-panel').classList.remove('hidden'); }
});
if (window.innerWidth > 900) $('#right-panel').classList.remove('hidden');

applyI18n();
boot();
