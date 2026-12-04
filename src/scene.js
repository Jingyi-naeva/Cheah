'use strict';
/* 第72阶段：场景·环境·物体·动态物·写作课程库（30课，初级→专家，中英双语100%同步）。 */
const { makeCourse } = require('./coursebase');
const course = makeCourse();
require('./scene_topics1')(course.P);
require('./scene_topics2')(course.P);
module.exports = course;
