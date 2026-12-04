'use strict';
/* 第73阶段：科技课程库聚合器（30课）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./tech_topics1')(course.P);
require('./tech_topics2')(course.P);
module.exports = course;
