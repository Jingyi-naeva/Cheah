'use strict';
/* 第73阶段：艺术学课程库聚合器（30课）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./art_topics1')(course.P);
require('./art_topics2')(course.P);
module.exports = course;
