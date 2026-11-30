'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'mind-'));
const mind = require('./src/mind');

const r1 = mind.respond('你好', 's1');
assert(r1.reply && r1.reply.length > 0, '应有回复');

mind.teach('天空是什么颜色', '天空是蓝色的');
const r2 = mind.respond('天空是什么颜色', 's1');
assert(r2.reply === '天空是蓝色的', '教过的问答应召回, got: ' + r2.reply);

const r3 = mind.respond('今天天气真好，我很开心', 's1');
assert(r3.reply, '陈述句应有回复');

const r4 = mind.respond('1加1等于几？', 's1');
assert(r4.reply.includes('还不会'), '未知问题应请求教学, got: ' + r4.reply);

const r5 = mind.respond('1加1等于2', 's1');
assert(r5.reply.includes('学会'), '紧随其后的答案应被学会, got: ' + r5.reply);

const r6 = mind.respond('1加1等于几？', 's2');
assert(r6.reply === '1加1等于2', '别的会话也应能问到, got: ' + r6.reply);

const r7 = mind.respond('我很难过很伤心', 's2');
assert(r7.reply.length > 0, '负面情绪应有回应');

mind.feedback('今天天气真好', 1);
const s = mind.stats();
assert(s.memories > 5 && s.vocab > 3, '记忆和词汇应增长: ' + JSON.stringify(s));
assert(mind.history(10).length > 5, '历史应可读');

for (let i = 0; i < 20; i++) mind.respond('测试消息' + i + ' 学习成长', 's1');

console.log('✅ 全部测试通过');
console.log('  stats:', JSON.stringify(s));
