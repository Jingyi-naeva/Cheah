'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const assert = require('assert');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'mind-http-'));
const PORT = 3199;

const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'inherit',
});

function req(method, urlPath, body, token, extraHeaders) {
  const headers = body ? { 'Content-Type': 'application/json' } : {};
  if (token) headers['Authorization'] = 'Bearer ' + token;
  if (extraHeaders) Object.assign(headers, extraHeaders);
  return fetch('http://127.0.0.1:' + PORT + urlPath, {
    method,
    headers,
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

(async () => {
  await waitFor(() => fetch('http://127.0.0.1:' + PORT + '/api/state'), 15000);

  const home = await req('GET', '/');
  assert(home.status === 200 && home.text.includes('RorLa'), 'index 应可访问');

  let r = await req('POST', '/api/register', { username: 'tester', password: 'secret66', email: 'tester57@gmail.com' });
  assert(r.status === 200 && JSON.parse(r.text).token, '注册应成功: ' + r.text);
  const token = JSON.parse(r.text).token;

  r = await req('POST', '/api/login', { username: 'tester', password: 'secret66' });
  assert(r.status === 200 && JSON.parse(r.text).token, '登录应成功');

  r = await req('POST', '/api/register', { username: 'CaseUser', password: 'secret66', email: 'case57@gmail.com' });
  assert(r.status === 200 && JSON.parse(r.text).token, '大小写用户名注册应成功: ' + r.text);

  r = await req('POST', '/api/login', { username: 'caseuser', password: 'secret66' });
  assert(r.status === 200 && JSON.parse(r.text).token, '登录应不区分大小写: ' + r.text);

  r = await req('POST', '/api/login', { username: 'tester', password: 'nope' });
  assert(r.status === 400, '错密码应被拒');

  r = await req('GET', '/api/me', null, token);
  const me = JSON.parse(r.text);
  assert(!me.guest && me.username === 'tester', '鉴权应生效: ' + r.text);

  r = await req('POST', '/api/chat', { sessionId: 'sA', text: '你好呀' }, token);
  assert(r.status === 200 && JSON.parse(r.text).reply, 'chat 应有回复');

  r = await req('POST', '/api/chat', { sessionId: 'sA', text: '猫喜欢吃什么？' }, token);
  assert(/(不会|不知道|答不上来|空白|不太确定|不确定|编)/.test(JSON.parse(r.text).reply), '未知问题应诚实承认');

  r = await req('POST', '/api/chat', { sessionId: 'sA', text: '猫喜欢吃鱼' }, token);
  assert(/(记住|记进记忆|学到|归我|学会)/.test(JSON.parse(r.text).reply), '答案应被学会');

  r = await req('POST', '/api/chat', { sessionId: 'sB', text: '猫喜欢吃什么？' }, token);
  assert(JSON.parse(r.text).reply.includes('鱼'), '跨会话应能召回');

  r = await req('POST', '/api/chat', { sessionId: 'sA', text: '天空是什么意思' }, token);
  assert(r.status === 200, '词典查询应可用');

  r = await req('POST', '/api/teach', { pattern: '你是谁', answer: '我是RorLa' }, token);
  assert(r.status === 200, 'teach 应成功');

  r = await req('POST', '/api/chat', { sessionId: 'sC', text: '你是谁？' }, token);
  assert(JSON.parse(r.text).reply === '我是RorLa', 'teach 后应答对');

  r = await req('POST', '/api/feedback', { kind: 'up', text: '很好很棒' }, token);
  assert(r.status === 200, 'feedback 应成功');

  r = await req('POST', '/api/verify', { type: 'qa', id: 999999, verdict: 'right' }, token);
  assert(r.status === 200, 'verify 应可调用（不存在的不报错）');

  r = await req('GET', '/api/state', null, token);
  const s = JSON.parse(r.text);
  assert(s.memories > 4 && s.vocab > 4 && s.dict > 100000, '状态应增长: ' + r.text);

  r = await req('GET', '/api/history', null, token);
  assert(JSON.parse(r.text).messages.length >= 4, '历史应可读');

  r = await req('GET', '/api/state');
  assert(JSON.parse(r.text).memories <= s.memories, '游客与用户数据应隔离');

  /* ===== 第58阶段：游客模式（每次全新、互不串看） ===== */
  const gk1 = Array.from({ length: 32 }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');
  const gk2 = Array.from({ length: 32 }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');

  r = await req('GET', '/api/me', null, null, { 'x-guest-key': gk1 });
  assert(r.status === 200 && JSON.parse(r.text).guest === true, '游客 key 应得到 guest:true: ' + r.text);

  r = await req('POST', '/api/chat', { text: '记住我的暗号是菠萝披萨', sessionId: 'g1' }, null, { 'x-guest-key': gk1 });
  assert(r.status === 200 && JSON.parse(r.text).reply, '游客聊天应可用: ' + r.text);

  r = await req('GET', '/api/history', null, null, { 'x-guest-key': gk1 });
  assert(JSON.parse(r.text).messages.length >= 1, '同一游客 key 应能看到自己的记录');

  r = await req('GET', '/api/history', null, null, { 'x-guest-key': gk2 });
  assert(JSON.parse(r.text).messages.length === 0, '不同游客 key 应互相隔离: ' + r.text);

  r = await req('GET', '/api/history', null, null, { 'x-guest-key': 'not-hex!' });
  assert(JSON.parse(r.text).messages.length === 0, '非法 key 应被当作纯匿名，拿不到任何数据');

  r = await req('POST', '/api/chat', { text: '你好', sessionId: 'g3' }, null, { 'x-guest-key': gk1.slice(0, 8) });
  assert(r.status === 200, '过短 key 应仍可匿名聊天（uid 0）');

  r = await req('GET', '/api/nope');
  assert(r.status === 404, '未知 API 应 404');

  r = await req('GET', '/../etc/passwd');
  assert(r.status !== 200 || !r.text.includes('root:'), '路径穿越应被阻止');

  console.log('✅ HTTP 端到端测试全部通过');
  console.log('  stats:', JSON.stringify(s));
  server.kill();
  process.exit(0);
})().catch(e => { console.error('❌', e.message); server.kill(); process.exit(1); });
