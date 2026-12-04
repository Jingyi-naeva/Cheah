'use strict';
/* 第73阶段：道德学/伦理学课程库聚合器（30课）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./eth_topics1')(course.P);
require('./eth_topics2')(course.P);
module.exports = course;
