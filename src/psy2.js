'use strict';
/* 第73阶段：心理学进阶课程库聚合器（30课）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./psy2_topics1')(course.P);
require('./psy2_topics2')(course.P);
module.exports = course;
