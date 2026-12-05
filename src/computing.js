'use strict';
/* 第81阶段：计程科系（计算机科学）课程库聚合器（20课，初级→专家，中英双语100%同步）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./computing_topics1')(course.P);
module.exports = course;
