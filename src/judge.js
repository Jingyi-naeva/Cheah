'use strict';
/* 第81阶段课程库：判断与评估（18课，初级→专家，中英双语100%同步，含自我评估/元认知卡片）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./judge_topics1')(course.P);
module.exports = course;
