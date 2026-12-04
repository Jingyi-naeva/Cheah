'use strict';
/* 第73阶段：物理学课程库聚合器（30课）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./phys_topics1')(course.P);
require('./phys_topics2')(course.P);
module.exports = course;
