'use strict';
/* 第79阶段：经济学课程库聚合器（24课）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./econ_topics1')(course.P);
module.exports = course;
