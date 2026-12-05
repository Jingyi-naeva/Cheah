'use strict';
/* 第73阶段：化学课程库聚合器（30课）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./chem_topics1')(course.P);
require('./chem_topics2')(course.P);
require('./chem_topics3')(course.P);
module.exports = course;
