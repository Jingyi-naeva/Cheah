'use strict';
/* 第81阶段课程库：科学总纲（12课，初级→专家，中英双语100%同步）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./scigen_topics1')(course.P);
module.exports = course;
