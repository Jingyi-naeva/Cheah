'use strict';
/* 第81阶段课程库：情绪学（20课，初级情绪→复杂反应→敏感→平静→无聊/空无→情绪调控，中英双语100%同步）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./emo_topics1')(course.P);
module.exports = course;
