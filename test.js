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

mind.respond('苹果是一种水果', 's3');
const rfq = mind.respond('苹果是什么？', 's3');
assert(rfq.reply.includes('水果'), '事实知识应能回答, got: ' + rfq.reply);

mind.respond('What is a dog?', 's4');
mind.respond('a dog is an animal', 's4');
const re3 = mind.respond('What is a dog?', 's5');
assert(re3.reply.toLowerCase().includes('animal'), '英文问答应能学会并召回, got: ' + re3.reply);

const rj = mind.respond('猫は可愛いです', 's6');
assert(rj.reply.length > 0, '日文输入应有回应');
assert(mind.tokenize('猫は可愛いです').length > 0, '日文应可分词');

const rk = mind.respond('안녕하세요 반갑습니다', 's6');
assert(rk.reply.length > 0, '韩文输入应有回应');

const rr = mind.respond('Привет, как дела', 's6');
assert(rr.reply.length > 0, '俄文输入应有回应');

mind.feedback('今天天气真好', 1);
const s = mind.stats();
assert(s.memories > 8 && s.vocab > 8, '记忆和词汇应增长: ' + JSON.stringify(s));
assert(s.facts >= 1, '事实应被抽取: ' + JSON.stringify(s));
assert(mind.history(10).length > 5, '历史应可读');

for (let i = 0; i < 20; i++) mind.respond('测试消息' + i + ' 学习成长', 's1');

console.log('✅ 全部测试通过');
console.log('  stats:', JSON.stringify(s));
