'use strict';
/* 第80阶段：人生哲学课程库聚合器（33课）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./lifephil_topics1')(course.P);
module.exports = course;
