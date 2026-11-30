'use strict';
(function () {
  const chat = document.getElementById('chat');
  const input = document.getElementById('input');
  const sendBtn = document.getElementById('send');
  const statsEl = document.getElementById('stats');
  const intro = document.getElementById('intro');

  let sessionId = localStorage.getItem('mind_session');
  if (!sessionId) {
    sessionId = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    localStorage.setItem('mind_session', sessionId);
  }

  let lastUserText = '';
  let lastTook = null;

  function addBubble(role, text) {
    if (intro.parentNode) intro.remove();
    const div = document.createElement('div');
    div.className = 'msg ' + role;
    div.textContent = text;
    if (role === 'mind') attachMindTools(div, text);
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
    return div;
  }

  function attachMindTools(div, text) {
    const tools = document.createElement('div');
    tools.className = 'tools';
    const up = document.createElement('span');
    up.textContent = '👍';
    up.onclick = () => sendFeedback(text, 'up');
    const down = document.createElement('span');
    down.textContent = '👎';
    down.onclick = () => sendFeedback(text, 'down');
    const teach = document.createElement('span');
    teach.textContent = '✏️ 教我';
    teach.onclick = () => {
      const better = prompt('它应该怎么回答？\n\n（针对你这句话：「' + lastUserText.slice(0, 40) + '」）');
      if (better && better.trim()) {
        fetch('/api/teach', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pattern: lastUserText, answer: better.trim() }),
        }).then(refreshStats);
      }
    };
    tools.append(up, down, teach);
    div.appendChild(tools);
    div.onclick = () => div.classList.toggle('selected');
  }

  function sendFeedback(text, kind) {
    fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, kind }),
    });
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

    fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, text }),
    })
      .then(r => r.json())
      .then(data => {
        typing.remove();
        if (data.reply) addBubble('mind', data.reply);
        if (data.thought) addBubble('thought', data.thought);
        if (typeof data.took_ms === 'number') {
          statsEl.setAttribute('data-took', '');
          lastTook = data.took_ms;
        }
        refreshStats();
      })
      .catch(() => {
        typing.remove();
        addBubble('mind', '（我走神了，网络好像出了问题，再说一次？）');
      })
      .finally(() => { busy = false; });
  }

  function refreshStats() {
    fetch('/api/state')
      .then(r => r.json())
      .then(s => {
        statsEl.textContent = '记忆 ' + s.memories + ' · 词汇 ' + s.vocab + ' · 问答 ' + s.qa + ' · 联想 ' + s.associations + ' · 知识 ' + (s.facts || 0) +
          (lastTook !== null ? ' · 反应 ' + lastTook + 'ms' : '');
      })
      .catch(() => {});
  }

  sendBtn.onclick = send;
  input.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });

  fetch('/api/history')
    .then(r => r.json())
    .then(data => {
      for (const m of (data.messages || [])) {
        if (m.role === 'user') addBubble('user', m.text);
        else if (m.role === 'mind') addBubble('mind', m.text);
        else if (m.role === 'thought') addBubble('thought', m.text);
      }
      if (!data.messages || !data.messages.length) {
        addBubble('mind', '你好。我是一张白纸，什么都不懂。但你说的话我都会记住，也会自己想问题。你愿意教我吗？');
      }
    })
    .catch(() => {});

  refreshStats();
})();
