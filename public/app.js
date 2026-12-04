'use strict';
(function () {
  const chat = document.getElementById('chat');
  const input = document.getElementById('input');
  const sendBtn = document.getElementById('send');
  const statsEl = document.getElementById('stats');
  const userArea = document.getElementById('userArea');
  const intro = document.getElementById('intro');
  const authMask = document.getElementById('authMask');
  const authTitle = document.getElementById('authTitle');
  const authUser = document.getElementById('authUser');
  const authEmail = document.getElementById('authEmail');
  const authPass = document.getElementById('authPass');
  const authError = document.getElementById('authError');
  const authGo = document.getElementById('authGo');
  const authSwitch = document.getElementById('authSwitch');
  const authClose = document.getElementById('authClose');
  const noticeEl = document.getElementById('aiNotice');
  const NOTICES = [
    '\u26a0\ufe0f AI\u53ea\u662f\u5de5\u5177\uff0c\u5982\u6709\u771f\u6b63\u9700\u8981\u8bf7\u53e6\u5bfb\u6c42\u5e2e\u52a9 | AI is only a tool. If you have real needs, please seek proper help.',
    '\u26a0\ufe0f AI\u672a\u5fc5\u56de\u7b54\u6b63\u786e\uff0c\u5982\u6709\u7591\u95ee\u8bf7\u5bfb\u4e13\u4e1a\u4eba\u58eb | AI may not always be correct. For doubts, please consult a professional.'
  ];
  let noticeIdx = 0;
  if (noticeEl) {
    noticeEl.textContent = NOTICES[0];
    setInterval(() => { noticeIdx = (noticeIdx + 1) % NOTICES.length; noticeEl.textContent = NOTICES[noticeIdx]; }, 5000);
  }

  let sessionId = localStorage.getItem('mind_session');
  if (!sessionId) {
    sessionId = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    localStorage.setItem('mind_session', sessionId);
  }
  let token = localStorage.getItem('mind_token') || '';
  let authMode = 'login';

  /* 游客身份（第58阶段）：每次打开页面生成全新随机 key（只在内存里，不保存）。
     刷新/重开页面 = 新 key = 全新开始，聊天记录不保留、不串看。 */
  let guestKey = '';
  try {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    guestKey = Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (e) { guestKey = ''; }

  function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    if (token) opts.headers['Authorization'] = 'Bearer ' + token;
    else if (guestKey) opts.headers['x-guest-key'] = guestKey;
    if (opts.body && typeof opts.body !== 'string') opts.body = JSON.stringify(opts.body);
    return fetch(path, opts);
  }

  let lastUserText = '';
  let lastTook = null;

  function renderUserArea(user) {
    userArea.textContent = '';
    if (user) {
      const name = document.createElement('span');
      name.textContent = '👤 ' + user.username;
      name.style.cursor = 'default';
      const out = document.createElement('span');
      out.textContent = '退出';
      out.onclick = () => {
        api('/api/logout', { method: 'POST' });
        token = '';
        localStorage.removeItem('mind_token');
        localStorage.removeItem('mind_user');
        renderUserArea(null);
        loadHistory();
      };
      const pwd = document.createElement('span');
      pwd.textContent = '改密码';
      pwd.style.cursor = 'pointer';
      pwd.style.marginLeft = '8px';
      pwd.onclick = async () => {
        try {
          /* 第59阶段：全自动 —— 不用再输邮箱，系统直接把验证码发到账号绑定的 Gmail */
          let sentTo = '';
          const r1 = await api('/api/password-code', { method: 'POST', body: {} });
          const d1 = await r1.json();
          if (d1.error) {
            if (d1.error.indexOf('绑定邮箱') >= 0 || d1.error.indexOf('没有绑定') >= 0) {
              const cur = prompt('你的账号还没绑定邮箱。\n第一步：输入当前密码验证身份：');
              if (cur === null) return;
              const ne = prompt('第二步：输入要绑定的 Gmail（xxx@gmail.com）：');
              if (ne === null) return;
              const rb = await api('/api/email', { method: 'POST', body: { currentPassword: cur, email: ne.trim() } });
              const db = await rb.json();
              if (db.error) { alert('绑定失败：' + db.error); return; }
              const r2 = await api('/api/password-code', { method: 'POST', body: {} });
              const d2 = await r2.json();
              if (d2.error) { alert('发送失败：' + d2.error); return; }
              sentTo = d2.sentTo || ne.trim();
            } else { alert('发送失败：' + d1.error); return; }
          } else {
            sentTo = d1.sentTo || '';
          }
          const toLine = sentTo ? '\n（已发到 ' + sentTo + '，验证码只对你们这个账号有效）' : '';
          const code = prompt('验证码已自动发到你的 Gmail 收件箱' + toLine + '\n输入邮件里的 6 位验证码（10分钟内有效）：');
          if (code === null) return;
          const newP = prompt('输入新密码（至少 8 位，必须同时含字母和数字，标点可以用）：');
          if (newP === null) return;
          const r3 = await api('/api/password', { method: 'POST', body: { code: code.trim(), newPassword: newP } });
          const d3 = await r3.json();
          alert(d3.error ? ('修改失败：' + d3.error) : '密码已修改，其他设备已自动退出');
        } catch (e) { alert('网络错误，再试一次'); }
      };
      userArea.append(name, pwd, out);
    } else {
      const btn = document.createElement('span');
      btn.textContent = '登录 / 注册';
      btn.onclick = () => openAuth('login');
      userArea.appendChild(btn);
    }
  }

  function openAuth(mode) {
    authMode = mode;
    authTitle.textContent = mode === 'login' ? '登录' : '注册新账号';
    authGo.textContent = mode === 'login' ? '登录' : '注册并登录';
    authEmail.hidden = mode !== 'register';
    authSwitch.textContent = mode === 'login' ? '没有账号？去注册' : '已有账号？去登录';
    if (mode === 'login' && !authUser.value) authUser.value = localStorage.getItem('mind_user') || '';
    authError.textContent = '';
    authMask.hidden = false;
  }
  authSwitch.onclick = () => openAuth(authMode === 'login' ? 'register' : 'login');
  authClose.onclick = () => { authMask.hidden = true; };
  authGo.onclick = async () => {
    authError.textContent = '';
    try {
      const r = await api('/api/' + authMode, {
        method: 'POST',
        body: { username: authUser.value.trim(), password: authPass.value, email: authEmail.value.trim() },
      });
      const data = await r.json();
      if (data.error) { authError.textContent = data.error; return; }
      token = data.token;
      localStorage.setItem('mind_token', token);
      localStorage.setItem('mind_user', data.user.username);
      authMask.hidden = true;
      renderUserArea(data.user);
      loadHistory();
      refreshStats();
    } catch (e) {
      authError.textContent = '网络错误，再试一次';
    }
  };

  function addBubble(role, text, ref) {
    if (intro.parentNode) intro.remove();
    text = String(text || '').slice(0, 3000);
    const div = document.createElement('div');
    div.className = 'msg ' + role;
    div.textContent = text;
    if (role === 'mind') attachMindTools(div, text, ref);
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
    return div;
  }

  function attachMindTools(div, text, ref) {
    const tools = document.createElement('div');
    tools.className = 'tools';
    if (ref && ref.id) {
      const right = document.createElement('span');
      right.className = 'v-right';
      right.textContent = '✓ 对';
      right.onclick = (e) => { e.stopPropagation(); sendVerify(ref, 'right'); };
      const wrong = document.createElement('span');
      wrong.className = 'v-wrong';
      wrong.textContent = '✗ 错';
      wrong.onclick = (e) => { e.stopPropagation(); sendVerify(ref, 'wrong'); };
      tools.append(right, wrong);
    }
    const up = document.createElement('span');
    up.className = 'fb';
    up.textContent = '👍';
    up.onclick = (e) => { e.stopPropagation(); sendFeedback(text, 'up'); };
    const down = document.createElement('span');
    down.className = 'fb';
    down.textContent = '👎';
    down.onclick = (e) => { e.stopPropagation(); sendFeedback(text, 'down'); };
    const teach = document.createElement('span');
    teach.className = 'teach';
    teach.textContent = '✏️ 教我';
    teach.onclick = (e) => {
      e.stopPropagation();
      const better = prompt('它应该怎么回答？\n\n（针对你这句话：「' + lastUserText.slice(0, 40) + '」）');
      if (better && better.trim()) {
        api('/api/teach', { method: 'POST', body: { pattern: lastUserText, answer: better.trim() } }).then(refreshStats);
      }
    };
    tools.append(up, down, teach);
    div.appendChild(tools);
    div.onclick = () => div.classList.toggle('selected');
  }

  function sendVerify(ref, verdict) {
    api('/api/verify', { method: 'POST', body: { type: ref.type, id: ref.id, verdict } }).then(refreshStats);
  }

  function sendFeedback(text, kind) {
    api('/api/feedback', { method: 'POST', body: { text, kind } });
  }

  let busy = false;
  function send() {
    const text = input.value.trim();
    if (!text || busy) return;
    busy = true;
    input.value = '';
    lastUserText = text;
    addBubble('user', text);
    const typing = document.createElement('div');
    typing.className = 'typing';
    typing.textContent = '正在想…';
    chat.appendChild(typing);
    chat.scrollTop = chat.scrollHeight;

    api('/api/chat', { method: 'POST', body: { sessionId, text } })
      .then(r => r.json())
      .then(data => {
        typing.remove();
        if (data.reply) addBubble('mind', data.reply, data.ref);
        if (data.thought) addBubble('thought', data.thought);
        if (typeof data.took_ms === 'number') lastTook = data.took_ms;
        refreshStats();
      })
      .catch(() => {
        typing.remove();
        addBubble('mind', '（我走神了，网络好像出了问题，再说一次？）');
      })
      .finally(() => { busy = false; });
  }

  function refreshStats() {
    api('/api/state')
      .then(r => r.json())
      .then(s => {
        statsEl.textContent = '词典 ' + s.dict + ' · 记忆 ' + s.memories + ' · 词汇 ' + s.vocab +
          ' · 问答 ' + s.qa + ' · 知识 ' + s.facts + ' · 联想 ' + s.associations +
          (lastTook !== null ? ' · 反应 ' + lastTook + 'ms' : '') +
          ' · IQ ' + (s.iq != null ? s.iq : 160) + ' · EQ ' + (s.eq != null ? s.eq : 100);
        const pw = document.getElementById('persistWarn');
        if (pw) pw.hidden = s.persist !== 'local';
      })
      .catch(() => {});
  }

  function loadHistory() {
    api('/api/history')
      .then(r => r.json())
      .then(data => {
        chat.querySelectorAll('.msg').forEach(el => el.remove());
        const msgs = data.messages || [];
        for (const m of msgs) {
          if (m.role === 'user') addBubble('user', m.text);
          else if (m.role === 'mind') addBubble('mind', m.text);
          else if (m.role === 'thought') addBubble('thought', m.text);
        }
        if (!msgs.length) {
          addBubble('mind', '你好。我是 RorLa，一张刚展开的白纸，现在还什么都不懂。但你说的话我都会记住，也会自己想问题。你愿意教我吗？');
        }
      })
      .catch(() => {});
  }

  sendBtn.onclick = send;
  input.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });

  token = localStorage.getItem('mind_token') || '';
  if (token) {
    api('/api/me').then(r => r.json()).then(me => {
      if (me.guest) {
        token = ''; localStorage.removeItem('mind_token');
        renderUserArea(null); openAuth('login');
        authError.textContent = '登录已过期，请重新登录（账号和资料仍保存在云端）。';
      }
      else renderUserArea({ username: me.username });
      loadHistory();
      refreshStats();
    }).catch(() => { loadHistory(); });
  } else {
    renderUserArea(null);
    openAuth('login');
    loadHistory();
  }
  refreshStats();
})();
