'use strict';
/* 第81阶段：变量与变化论课程库聚合器（22课，初级→专家，中英双语100%同步）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./change_topics1')(course.P);
module.exports = course;
