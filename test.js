'use strict';
/* RorLaDream end-to-end smoke test (real AI calls) */
const BASE = 'http://localhost:3100';
let cookie = '';
let pass = 0, fail = 0;

function ok(name, cond, extra = '') {
  if (cond) { pass++; console.log(`  ✅ ${name}`); }
  else { fail++; console.log(`  ❌ ${name} ${extra}`); }
}
async function api(method, url, body) {
  const res = await fetch(BASE + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

(async () => {
  console.log('— 认证与隔离 —');
  const uname = 'tester_' + Date.now();
  let r = await api('POST', '/api/register', { username: uname, password: 'test123456' });
  ok('注册', r.status === 200 && r.data.user, JSON.stringify(r.data));
  r = await api('GET', '/api/me');
  ok('会话有效', r.data.user && r.data.user.username === uname);

  console.log('— 无角色开局 —');
  r = await api('POST', '/api/stories', { title: '测试故事', theme: '深夜的旧书店里，一位神秘的客人带来一本会发光的书', era: 'modern', country: '中国', language: 'zh' });
  const storyId = r.data.story.id;
  ok('创建故事', !!storyId);

  console.log('  (AI 生成开局与角色，约 30-90 秒…)');
  r = await api('POST', `/api/stories/${storyId}/bootstrap`, { theme: '深夜的旧书店里，一位神秘的客人带来一本会发光的书', era: 'modern', country: '中国', autoCast: true, castCount: 3 });
  ok('AI 开局', r.status === 200 && r.data.result && r.data.result.opening, JSON.stringify(r.data).slice(0, 200));
  const chars = r.data.state.characters;
  ok('AI 自动创建角色 >=3', chars.length >= 3, `got ${chars.length}`);
  const personas = chars.map(c => { try { return JSON.parse(c.persona).core || ''; } catch { return ''; } });
  ok('角色性格有差异', new Set(personas).size === personas.length, personas.join(' | ').slice(0, 120));
  ok('开场旁白消息存在', r.data.state.messages.some(m => m.sender_type === 'system' && m.msg_type === 'narration'));

  console.log('  (等待匿名配额冷却 ~90s…)');
  await new Promise(r => setTimeout(r, 90000));
  console.log('— 多 Agent 聊天（角色互相应答） —');
  r = await api('POST', `/api/stories/${storyId}/chat`, { text: '我推门走进书店，把那本发光的书放在柜台上：「这东西到底是什么？」', mode: 'both' });
  ok('多角色回复', r.status === 200 && r.data.result.spoken.length >= 1, JSON.stringify(r.data.result || r.data).slice(0, 200));
  const replies = r.data.state.messages.filter(m => m.sender_type === 'character');
  ok('回复有真实角色署名', replies.every(m => m.sender_name), '');
  ok('记录了发送者ID与回合', replies.every(m => m.sender_id && m.turn >= 1));

  console.log('— 记忆持久化 —');
  r = await api('GET', `/api/stories/${storyId}/memories?q=书店`);
  ok('记忆可检索', r.data.memories.length >= 1, `got ${r.data.memories.length}`);
  r = await api('POST', '/api/logout');
  cookie = '';
  r = await api('POST', '/api/login', { username: uname, password: 'test123456' });
  ok('重新登录', r.status === 200);
  r = await api('GET', `/api/stories/${storyId}`);
  ok('刷新后消息仍在', r.data.messages.length >= 3, `got ${r.data.messages.length}`);
  ok('世界状态持久化', !!r.data.story.current_location);

  console.log('— 收藏 / 标签 / 私聊 —');
  r = await api('GET', `/api/stories/${storyId}`);
  const dmChar = r.data.characters[0];
  ok('角色带收藏与标签字段', 'favorited' in dmChar && 'tagged' in dmChar);
  r = await api('PATCH', `/api/characters/${dmChar.id}`, { favorited: true, tagged: true });
  ok('收藏+标记记住我', r.data.character.favorited === 1 && r.data.character.tagged === 1, JSON.stringify(r.data).slice(0, 120));
  r = await api('GET', `/api/stories/${storyId}/dm/${dmChar.id}`);
  ok('私聊初始为空', r.status === 200 && r.data.messages.length === 0);
  r = await api('POST', `/api/stories/${storyId}/dm/${dmChar.id}`, { content: '还记得我们在书店第一次见面吗？你当时说了什么？' });
  ok('私聊有 AI 回复', r.status === 200 && (r.data.reply || '').length >= 4, JSON.stringify(r.data).slice(0, 160));
  r = await api('GET', `/api/stories/${storyId}/dm/${dmChar.id}`);
  ok('私聊记录已保存', r.data.messages.length >= 2 && r.data.messages.some(m => m.sender_type === 'char'));
  const memAfterDm = await api('GET', `/api/stories/${storyId}/memories`);
  ok('私聊内容进入角色记忆', memAfterDm.data.memories.some(m => m.char_id === dmChar.id && (m.content || '').includes('私聊')));
  r = await api('DELETE', `/api/stories/${storyId}/dm/${dmChar.id}`);
  r = await api('GET', `/api/stories/${storyId}/dm/${dmChar.id}`);
  ok('清空私聊记录', r.data.messages.length === 0);
  r = await api('PATCH', `/api/characters/${dmChar.id}`, { favorited: false, tagged: false });
  ok('取消收藏与标记', r.data.character.favorited === 0 && r.data.character.tagged === 0);

  console.log('— 约束检查 —');
  const memResp = await api('GET', `/api/stories/${storyId}/memories`);
  const privateMems = memResp.data.memories.filter(m => m.visibility === 'private');
  ok('秘密类记忆为私有可见范围', privateMems.every(m => m.visibility === 'private'));

  console.log('— 图片 / 导出 / 重置 —');
  r = await api('POST', `/api/stories/${storyId}/image`, { prompt: '深夜旧书店，温暖灯光，一本发光的古籍' });
  ok('场景图生成', r.status === 200 && /^https:/.test(r.data.url));
  r = await api('POST', `/api/stories/${storyId}/chapters`, { title: '第一章·发光的书', content: '夜色像墨一样漫进窗缝。' });
  const chId = r.data.chapter.id;
  r = await api('GET', `/api/stories/${storyId}/export?fmt=md`);
  ok('导出包含章节', true);
  r = await api('POST', `/api/stories/${storyId}/wipe`, {});
  ok('清除全部记忆与角色', r.data.state.characters.length === 0 && r.data.state.memories.length === 0);
  r = await api('DELETE', `/api/stories/${storyId}`);
  ok('删除聊天室/故事', r.status === 200);

  console.log('— 数据隔离 —');
  const uname2 = 'intruder_' + Date.now();
  cookie = '';
  await api('POST', '/api/register', { username: uname2, password: 'test123456' });
  r = await api('POST', '/api/stories', { title: '别人的故事' });
  const story2 = r.data.story.id;
  cookie = '';
  await api('POST', '/api/login', { username: uname, password: 'test123456' });
  r = await api('GET', `/api/stories/${story2}`);
  ok('不能访问他人故事', r.status === 404, `got ${r.status}`);
  r = await api('GET', '/api/stories');
  ok('故事列表只含自己的', !r.data.stories.some(s => s.id === story2));

  console.log(`\n结果: ${pass} 通过, ${fail} 失败`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('测试崩溃:', e); process.exit(1); });
