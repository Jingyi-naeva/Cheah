// 第68阶段：数学课程库（幼儿园→博士，中英双语）—— 数据文件，由 src/math.js 调用
module.exports = function addTopics(T) {
// lv0 幼儿园
T(0, '数数|counting', '数数是按顺序说出数字：1、2、3……它是一切数学的起点，先会数，才谈得上算。', 'Counting is saying numbers in order: 1, 2, 3... It is the start of all mathematics - count first, calculate later.');
T(0, '数字|digit|numerals', '数字是写数的符号：0、1、2、3、4、5、6、7、8、9，用这十个符号能写出任何数。', 'Digits are the symbols we write numbers with: 0-9. With these ten symbols any number can be written.');
T(0, '比较大小|比大小|comparison', '比较大小就是看谁多谁少：3 比 2 大，用符号写成 3 > 2；一样多就用等号 =。', 'Comparison is deciding which is more: 3 is greater than 2, written 3 > 2; equal amounts use =.');
T(0, '形状|图形|shape', '形状是物体的轮廓：圆形、三角形、正方形、长方形。认识形状是几何的第一步。', 'Shapes are outlines of things: circle, triangle, square, rectangle. Knowing shapes is the first step of geometry.');
T(0, '分类|分类整理|sorting', '分类是把一样的东西放一堆：按颜色分、按大小分。分类练的是找共同点。', 'Sorting is putting alike things together - by color, by size. It trains finding what things share.');
T(0, '规律|找规律|pattern', '规律是重复出现的模式，比如红-蓝-红-蓝。找到规律就能预测下一个是什么。', 'A pattern is something that repeats, like red-blue-red-blue. Find the pattern and you can predict what comes next.');
T(0, '加法概念|合起来|加法是什么', '加法是把两堆合起来数一遍：2 个加 3 个，合在一起数是 5 个，写作 2+3=5。', 'Addition is putting two groups together and counting: 2 things plus 3 things makes 5, written 2+3=5.');
T(0, '减法概念|拿走|减法是什么', '减法是从一堆里拿走一些再看剩多少：5 个拿走 2 个剩 3 个，写作 5-2=3。', 'Subtraction is taking some away and seeing what is left: 5 take away 2 leaves 3, written 5-2=3.');
// lv1 小学
T(1, '加法|addition', '加法把两个数合成一个数，符号是 +。它满足交换律：3+5 = 5+3 = 8。', 'Addition combines two numbers into one, symbol +. It is commutative: 3+5 = 5+3 = 8.');
T(1, '减法|subtraction', '减法是从一个数里去掉另一个数，符号是 -。它是加法的逆运算：8-5=3 因为 3+5=8。', 'Subtraction takes one number away from another, symbol -. It undoes addition: 8-5=3 because 3+5=8.');
T(1, '乘法|multiplication', '乘法是相同的数连加的快捷方式：3×4 就是 3+3+3+3=12。乘法和加法一样满足交换律。', 'Multiplication is fast repeated addition: 3×4 means 3+3+3+3=12. Like addition, it is commutative.');
T(1, '除法|division', '除法是平均分：12 里面有几个 3？有 4 个，写作 12÷3=4。除法是乘法的逆运算。', 'Division is fair sharing: how many 3s fit in 12? Four, written 12÷3=4. Division undoes multiplication.');
T(1, '乘法口诀|九九乘法表|times table', '乘法口诀把 1 到 9 相互相乘的结果背熟，比如三七二十一。熟了之后乘法就能脱口而出。', 'The times table is the memorized products of 1-9, like 3×7=21. Know it cold and multiplication becomes instant.');
T(1, '进位|carry', '加法里某一位满十就向前进一位，这叫进位：27+15，个位 7+5=12，写 2 进 1，得 42。', 'When a digit column reaches ten it carries into the next: 27+15 - ones 7+5=12, write 2 carry 1, giving 42.');
T(1, '借位|borrow', '减法里不够减就向上一位借一当十，这叫借位：52-27，个位 2 不够减 7，向十位借，得 25。', 'When a digit is too small to subtract it borrows ten from the left: 52-27 gives 25.');
T(1, '整数|whole number', '整数是没有小数部分的数：负一、零、一、二……我们最先学的是正整数和零。', 'Integers are numbers with no fractional part: -2, -1, 0, 1, 2... We start with the positive ones and zero.');
T(1, '奇数|偶数|odd|even', '能被 2 整除的是偶数（0、2、4……），不能的是奇数（1、3、5……）。奇偶相间，无限延伸。', 'Numbers divisible by 2 are even (0, 2, 4...); the rest are odd (1, 3, 5...). They alternate forever.');
T(1, '分数|fraction', '分数表示把一个整体平均分成几份取其中几份：3/4 就是四份取三份。上面叫分子，下面叫分母。', 'A fraction is equal parts of a whole: 3/4 is three of four equal parts. Top is numerator, bottom denominator.');
T(1, '分数运算|分数加减乘除', '分数加减要先通分（化成同分母），乘法分子乘分子、分母乘分母，除法乘以除数的倒数。', 'Add or subtract fractions with a common denominator; multiply tops and bottoms; dividing means multiplying by the reciprocal.');
T(1, '小数|decimal', '小数用小数点把整数和小数部分分开：3.14 就是三又百分之十四。小数和分数可以互化。', 'A decimal splits whole and part with a point: 3.14 is three and fourteen hundredths. Decimals and fractions convert into each other.');
T(1, '小数运算|小数加减乘除', '小数加减要小数点对齐再算；乘法先当整数乘，再数清总共几位小数点回去。', 'Line up decimal points to add or subtract; for multiplication multiply as whole numbers, then place the point by counting decimal places.');
T(1, '百分数|百分比|percent|percentage', '百分数是分母为 100 的分数：% 就是「每一百」。75% 就是 75/100 = 0.75。', 'A percentage is a fraction over 100: % means per hundred. 75% is 75/100 = 0.75.');
T(1, '比和比例|比例|ratio|proportion', '比是两个量的倍数关系（3:2），比例是两个比相等（3:2 = 9:6）。比例在地图、配方里到处都是。', 'A ratio compares two quantities (3:2); a proportion says two ratios are equal (3:2 = 9:6). Maps and recipes are full of them.');
T(1, '约数|倍数|divisor|multiple', '能整除某数的数是它的约数，被它整除的是它的倍数。12 的约数有 1、2、3、4、6、12。', 'Divisors divide a number exactly; multiples are what it divides. The divisors of 12 are 1, 2, 3, 4, 6, 12.');
T(1, '质数|素数|合数|prime', '质数只有 1 和它自己两个约数：2、3、5、7、11……2 是唯一的偶质数。约数多于两个的是合数。', 'A prime has exactly two divisors, 1 and itself: 2, 3, 5, 7, 11... 2 is the only even prime. More divisors means composite.');
T(1, '最大公约数|gcd', '最大公约数是几个数共有的约数里最大的：12 和 18 的最大公约数是 6，常用来约分。', 'The greatest common divisor is the largest shared divisor: gcd(12,18)=6, often used to reduce fractions.');
T(1, '最小公倍数|lcm', '最小公倍数是几个数共有的倍数里最小的：4 和 6 的最小公倍数是 12，通分时要用它。', 'The least common multiple is the smallest shared multiple: lcm(4,6)=12, needed for common denominators.');
T(1, '未知数|用字母表示数|unknown', '用字母代替不知道的数：a+3=7，那 a 就是 4。这是从算术走向代数的第一步。', 'A letter stands for the unknown: a+3=7 means a is 4. This is the first step from arithmetic to algebra.');
T(1, '周长|perimeter', '周长是围一圈的长度：长方形周长 =（长+宽）×2。沿着边走一圈就是周长。', 'Perimeter is the distance around: rectangle perimeter = 2×(length+width). Walk the boundary and that is it.');
T(1, '面积|area', '面积是一块面的大小：长方形面积 = 长×宽，正方形 = 边×边。铺满它要多少块 1×1 就是多少面积。', 'Area measures a surface: rectangle = length×width, square = side×side. How many unit squares fill it.');
T(1, '角|角度|angle', '角是两条射线张开的程度，直角 90°，平角 180°。小于 90° 是锐角，大于 90° 小于 180° 是钝角。', 'An angle measures the opening between two rays: right angle 90°, straight angle 180°; acute below 90°, obtuse between 90° and 180°.');
T(1, '三角形|triangle', '三角形有三条边三个角，内角和永远是 180°。两边之和一定大于第三边。', 'A triangle has three sides and three angles, always summing to 180°. Any two sides together exceed the third.');
T(1, '四边形|长方形|正方形|quadrilateral', '四边形有四条边：正方形四边相等四角直角，长方形对边相等四角直角，内角和 360°。', 'Quadrilaterals have four sides: a square has equal sides and right angles, a rectangle equal opposite sides; angles sum to 360°.');
T(1, '圆|circle|半径|直径', '圆是到定点等距的点的集合：定点是圆心，这段距离是半径 r，直径 d=2r，绕一圈的长度（周长）= 2πr。', 'A circle is all points equally distant from a center: that distance is radius r, diameter d=2r, circumference = 2πr.');
T(1, '长方体|体积|volume', '体积是占多大空间：长方体体积 = 长×宽×高。1 立方厘米能装 1 毫升水。', 'Volume is space occupied: box volume = length×width×height. One cubic centimeter holds one milliliter of water.');
T(1, '单位换算|单位|unit conversion', '同一量可以用不同单位：1 米=100 厘米，1 千克=1000 克，1 小时=60 分。换算就是乘或除以进率。', 'The same quantity has different units: 1 m = 100 cm, 1 kg = 1000 g, 1 h = 60 min. Convert by multiplying or dividing by the rate.');
T(1, '统计表|条形图|统计图|bar chart', '统计表把数据列成表，条形图用高低不同的条子表示多少，一眼能看出谁最多。', 'A table lists data; a bar chart shows amounts as bars, so the biggest stands out at a glance.');
T(1, '平均数|平均值|average', '平均数 = 总和 ÷ 个数：2、4、9 的平均数是 15÷3=5。它表示整体的「一般水平」。', 'The average is the sum divided by the count: the average of 2, 4, 9 is 15÷3=5, the typical level of the group.');
T(1, '负数|正负数|negative number', '比零小的数是负数，比如零下 3 度写成 -3。数轴上 0 右边是正数，左边是负数。', 'Numbers below zero are negative: 3 degrees below zero is -3. On the number line positives sit right of 0, negatives left.');
};
