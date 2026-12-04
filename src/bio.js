'use strict';
/* 第73阶段：生物学课程库聚合器（30课）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./bio_topics1')(course.P);
require('./bio_topics2')(course.P);
module.exports = course;
