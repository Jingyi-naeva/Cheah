'use strict';
/* 第72阶段：宗教学 + 宗教哲学 课程库（32课，道教第一，初级→专家，中英双语100%同步）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./rel_topics1')(course.P);
require('./rel_topics2')(course.P);
require('./rel_topics3')(course.P);
module.exports = course;
