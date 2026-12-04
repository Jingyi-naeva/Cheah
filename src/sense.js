'use strict';
/* 第79阶段：常识课课程库聚合器（20课）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./sense_topics1')(course.P);
module.exports = course;
