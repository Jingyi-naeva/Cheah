'use strict';
/* 第81阶段：地理学课程库聚合器（21课，初级→专家，中英双语100%同步）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./geo_topics1')(course.P);
module.exports = course;
