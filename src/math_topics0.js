// 第68阶段：数学总称词条（让「什么是微积分/线性代数/数学」这类大问题也能答）
module.exports = function addTopics0(T) {
T(1, '数学|math|mathematics', '数学是研究数量、结构、变化与空间的学问：从数数、算账，到方程、几何，再到微积分、群论。它是所有科学的通用语言。', 'Mathematics studies quantity, structure, change and space - from counting and arithmetic to equations, geometry, calculus and group theory. It is the common language of all sciences.');
T(4, '微积分|calculus', '微积分研究变化，两大支柱：微分（求瞬时变化率，如速度）与积分（求累积量，如面积）。牛顿和莱布尼茨各自独立发明了它。', 'Calculus is the mathematics of change, with two pillars: derivatives (instantaneous rates, like velocity) and integrals (accumulation, like area). Newton and Leibniz created it independently.');
T(4, '极限|limits', '极限描述无限逼近的落点：0.9、0.99、0.999…… 趋近 1。它是微分和积分的共同地基。', 'A limit is where endless approach lands: 0.9, 0.99, 0.999... closing in on 1. Limits are the shared foundation of derivatives and integrals.');
T(4, '线性代数|linear algebra', '线性代数研究向量、矩阵与线性变换：解方程组、旋转图形、压缩数据（图像、搜索排序）都靠它。', 'Linear algebra studies vectors, matrices and linear transformations: solving systems, rotating graphics, compressing data (images, search ranking) all run on it.');
T(4, '概率论|probability theory', '概率论用数学描述随机：从抛硬币到股票波动。公理、条件概率、大数定律、中心极限定理是骨架。', 'Probability theory describes randomness mathematically: coin flips to stock swings. Axioms, conditional probability and the limit theorems form its skeleton.');
T(4, '统计学|statistics', '统计学从数据中提取结论：描述（平均、方差）与推断（估计、检验、回归）。抽样要有代表性，相关不是因果。', 'Statistics draws conclusions from data: description (mean, variance) and inference (estimation, testing, regression). Samples must be representative; correlation is not causation.');
T(4, '代数|algebra', '代数用符号代替数来研究运算规律：从解方程到群、环、域。它的精神是「 structure 重于具体数字」。', 'Algebra replaces numbers with symbols to study how operations behave: from solving equations to groups, rings and fields. Structure matters more than particular numbers.');
T(4, '几何|geometry', '几何研究形状、大小与空间关系：从三角形内角和，到圆锥曲线，再到弯曲空间的黎曼几何。', 'Geometry studies shape, size and spatial relations: from triangle angles to conic sections to Riemannian geometry of curved space.');
T(4, '数论|number theory', '数论研究整数的性质：质数、整除、同余。它「最纯」，也最实用——现代密码学就建在它上面。', 'Number theory studies the integers: primes, divisibility, congruence. The purest of sciences, and practical too - modern cryptography is built on it.');
T(4, '离散数学|discrete math', '离散数学研究「一个一个数」的结构：逻辑、集合、图论、组合。计算机科学的数学基础就是它。', 'Discrete math studies countable structures: logic, sets, graphs, combinatorics. It is the mathematical bedrock of computer science.');
T(3, '三角函数|trigonometry', '三角函数用角描述三角形边的关系：正弦、余弦、正切。周期运动（波、振动、交流电）都由它们刻画。', 'Trigonometric functions relate angles to triangle sides: sine, cosine, tangent. Every periodic motion - waves, vibration, AC power - is drawn with them.');
T(5, '拓扑|topology', '拓扑学研究连续变形下不变的性质：橡皮膜几何。咖啡杯和甜甜圈在拓扑里是同一种形状。', 'Topology studies what survives continuous deformation - rubber-sheet geometry. A coffee cup and a doughnut are the same shape there.');
T(4, '方程|equation', '方程是含未知数的等式：解方程就是找出让等式成立的未知数的值。从一元一次到微分方程，都是这个思想。', 'An equation is an equality with an unknown; solving means finding the values that make it true. From linear equations to differential equations, one idea throughout.');
};
