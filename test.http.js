'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'mind-http-'));
const PORT = 3199;

const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'inherit',
});

function req(method, urlPath, body) {
  return fetch('http://127.0.0.1:' + PORT + urlPath, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  }).then(async r => ({ status: r.status, text: await r.text() }));
}

async function waitFor(fn, ms) {
  const end = Date.now() + ms;
  for (;;) {
    try { return await fn(); } catch (e) {}
    if (Date.now() > end) throw new Error('server did not start');
    await new Promise(r => setTimeout(r, 300));
  }
}

const assert = require('assert');

(async () => {
  await waitFor(() => fetch('http://127.0.0.1:' + PORT + '/api/state'), 15000);

  const home = await req('GET', '/');
  assert(home.status === 200 && home.text.includes('白纸之心'), 'index 应可访问');

  let r = await req('POST', '/api/chat', { sessionId: 'sA', text: '你好呀' });
  assert(r.status === 200 && JSON.parse(r.text).reply, 'chat 应有回复: ' + r.text);

  r = await req('POST', '/api/chat', { sessionId: 'sA', text: '猫喜欢吃什么？' });
  assert(JSON.parse(r.text).reply.includes('还不会'), '未知问题应请求教学: ' + r.text);

  r = await req('POST', '/api/chat', { sessionId: 'sA', text: '猫喜欢吃鱼' });
  assert(JSON.parse(r.text).reply.includes('学会'), '答案应被学会: ' + r.text);

  r = await req('POST', '/api/chat', { sessionId: 'sB', text: '猫喜欢吃什么？' });
  assert(JSON.parse(r.text).reply.includes('鱼'), '跨会话应能召回: ' + r.text);

  r = await req('POST', '/api/teach', { pattern: '你是谁', answer: '我是白纸之心' });
  assert(r.status === 200, 'teach 应成功');

  r = await req('POST', '/api/chat', { sessionId: 'sC', text: '你是谁？' });
  assert(JSON.parse(r.text).reply === '我是白纸之心', 'teach 后应答对: ' + r.text);

  r = await req('POST', '/api/feedback', { kind: 'up', text: '很好很棒' });
  assert(r.status === 200, 'feedback 应成功');

  r = await req('GET', '/api/state');
  const s = JSON.parse(r.text);
  assert(s.memories > 4 && s.vocab > 4, '状态应增长: ' + r.text);

  r = await req('GET', '/api/history');
  assert(JSON.parse(r.text).messages.length >= 4, '历史应可读');

  r = await req('GET', '/api/nope');
  assert(r.status === 404, '未知 API 应 404');

  r = await req('GET', '/../etc/passwd');
  assert(r.status !== 200 || !r.text.includes('root:'), '路径穿越应被阻止');

  console.log('✅ HTTP 端到端测试全部通过');
  console.log('  stats:', JSON.stringify(s));
  server.kill();
  process.exit(0);
})().catch(e => { console.error('❌', e.message); server.kill(); process.exit(1); });
