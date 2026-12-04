'use strict';
/* 第73阶段：法律学课程库聚合器（40课：法理体系12 + 国际刑法14 + 各国法律14）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./law_topics1')(course.P);
require('./law_topics2')(course.P);
require('./law_topics3')(course.P);
require('./law_topics4')(course.P);
module.exports = course;
