'use strict';
/* 第72阶段：社会学课程库（30课，初级→专家，中英双语100%同步）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./soc_topics1')(course.P);
require('./soc_topics2')(course.P);
module.exports = course;
