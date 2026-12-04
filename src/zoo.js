'use strict';
/* 第77阶段：动物百科课程库聚合器（48课）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./zoo_topics1')(course.P);
require('./zoo_topics2')(course.P);
require('./zoo_topics3')(course.P);
module.exports = course;
