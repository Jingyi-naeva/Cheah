'use strict';
/* 第81阶段：电子学课程库聚合器（20课，初级→专家，中英双语100%同步）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./electro_topics1')(course.P);
module.exports = course;
