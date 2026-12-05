'use strict';
const store = require('./store');
const dict = require('./dict');
const sent = require('./sent');
const mathlib = require('./math');
const psylib = require('./psy');
const soclib = require('./soc');
const rellib = require('./rel');
const scenelib = require('./scene');
const physlib = require('./phys');
const biolib = require('./bio');
const chemlib = require('./chem');
const artlib = require('./art');
const techlib = require('./tech');
const zoolib = require('./zoo');
const senselib = require('./sense');
const econlib = require('./econ');
const lifephillib = require('./lifephil');
const psy2lib = require('./psy2');
const ethlib = require('./eth');
const lawlib = require('./law');
const changelib = require('./change');
const electrolib = require('./electro');
const computinglib = require('./computing');
const geolib = require('./geo');
const enginlib = require('./engin');
const scigenlib = require('./scigen');
const judgelib = require('./judge');
const emolib = require('./emo');

/* ============ 天生本能（内置的最小底座，其余全部靠后天学习） ============ */

const STOPWORDS = new Set(('的了是在我和你他她它它们您咱们这那个有没人什么怎么为什么谁哪' +
  '哪里什么时候如何会不会能不能是不是好不好吗呢吧啊呀哦嗯哦噢嘛啦咯呗哈嘿' +
  '也都很就还才只被把给让向往从对跟和以及或者但是因为所以如果虽然然而意思' +
  'the a an and or of to in on at is are was were be been being i you he she it we they ' +
  'this that these those what how why who where when do does did done can could will would ' +
  'shall should may might must have has had not no yes so if but for with about mean meaning').split(' '));

const POS_SEED = { '喜欢': 0.8, '爱': 0.9, '开心': 0.8, '高兴': 0.8, '快乐': 0.8, '谢谢': 0.7, '感谢': 0.7, '棒': 0.7, '厉害': 0.7, '太好了': 0.8, '美': 0.6, '好玩': 0.7, '哈哈': 0.6, '笑': 0.4, '幸福': 0.8, '聪明': 0.7, '对': 0.5, '正确': 0.6, 'love': 0.9, 'like': 0.6, 'happy': 0.8, 'thanks': 0.7, 'great': 0.7, 'good': 0.6, 'nice': 0.6, 'right': 0.5, 'correct': 0.6 };
const NEG_SEED = { '讨厌': -0.8, '恨': -0.9, '难过': -0.8, '伤心': -0.8, '生气': -0.7, '愤怒': -0.8, '害怕': -0.7, '恐惧': -0.7, '烦': -0.6, '哭': -0.6, '累': -0.5, '坏': -0.6, '垃圾': -0.8, '丑': -0.6, '蠢': -0.7, '笨': -0.6, '痛': -0.7, '孤独': -0.7, '错': -0.5, '错误': -0.6, '不对': -0.5, 'hate': -0.9, 'sad': -0.8, 'angry': -0.7, 'bad': -0.6, 'awful': -0.7, 'tired': -0.5, 'cry': -0.6, 'wrong': -0.5 };

const TEMPLATES = {
  zh: {
    recall: [
      '我记得你说过：「{mem}」',
      '关于{topic}，我记着一条：「{mem}」',
      '你提到{topic}，这让我想起：「{mem}」',
    ],
    guess: [
      '我不太懂「{topic}」，它是什么意思？',
      '「{topic}」这个我还没学过，你能给我讲讲吗？',
      '关于「{topic}」我想再多了解一点，你能多说一说吗？',
    ],
    dictTalk: [
      '你提到「{word}」，我懂这个词（{sense}）。想聊聊它的哪方面？',
      '「{word}」我是懂的（{sense}）。你想从哪里说起？',
      '嗯，「{word}」我知道（{sense}）。说下去，我听着。',
    ],
    dictMeaning: [
      '「{word}」的意思是：{sense}。这个词我懂了，你想聊它的什么？',
      '「{word}」我懂——意思是{sense}。你想从哪里说起？',
      '嗯，「{word}」的意思是{sense}。还想知道它的什么？',
    ],
    dictRead: [
      '「{word}」读 {pinyin}。',
      '「{word}」的读音是 {pinyin}。要我讲讲它的意思吗？',
    ],
    dictTrans: [
      '「{word}」用英文说是：{sense}。',
      '「{word}」的英文意思是：{sense}。',
    ],
    subjectOverview: [
      '「{name}」这门课我有 {total} 节，从初学到专业，已经自学完 {learned} 节——比如{nameList}，这些我都能拿出来讲。想听哪一块？也可以直接考我。',
      '我在自学{name}：一共 {total} 节（初级→专家），已学 {learned} 节。比如{nameList}。你想从哪个角度聊？',
    ],
    capabilities: [
      '我现在会的科目：{list}。全部从初学到专业自学着——你可以随便问，也可以考我。想先听哪一门？',
    ],
    metaTest: [
      '懂——问题我接得住。你是想测我会不会好好答题：会的我直接答，不会的我老实说不会，不编。想考就直接出题。',
      '我懂你的意思了——刚那句是在测我答不答得上。这样测：真问我就认真答，不会的我不装懂。现在出题也行。',
      '接得住。测试我收到了——我答题的规矩：先想清楚再答，答不上就承认，不牛头不对马嘴。你出题吧。',
    ],
    detailNote: [
      '顺便说一句，你提到的「{d}」这个细节我记住了。',
      '细节我也没有放过：{d}。',
      '我注意到你说到「{d}」——这个细节很重要。',
    ],
    dictMeaningEx: [
      '「{word}」我懂——比如这样用：{ex}。你想聊它的什么？',
      '「{word}」这个词我会用——比如：{ex}。还想知道它的什么？',
      '嗯，「{word}」我懂，用起来是这样的：{ex}。你想从哪里说起？',
    ],
    dictTalkEx: [
      '你提到「{word}」，我懂这个词——比如这样用：{ex}。想聊聊它的哪方面？',
      '「{word}」我是懂的——比如：{ex}。你想从哪里说起？',
      '嗯，「{word}」我知道，可以这样用：{ex}。说下去，我听着。',
    ],
    dictNewEx: [
      '「{word}」这个词我刚记下来——比如这样用：{ex}。记住了，你随时考我。',
      '刚把「{word}」收进记忆——用它可以说：{ex}。下次你提它我都记得。',
      '「{word}」我刚学会——比如：{ex}。又多记住了一个词。',
    ],
    dictNewTalk: [
      '「{word}」这个词我刚记下来（{sense}）。以后你提它我都记得。',
      '刚认识「{word}」——{sense}。谢谢你陪我学到新词。',
      '「{word}」我刚收进记忆（{sense}）。接着说，我在听。',
    ],
    dictNewMeaning: [
      '「{word}」我刚记下来，意思是{sense}。记住了，你随时考我。',
      '刚学会「{word}」——{sense}。这个词我存进记忆了。',
      '「{word}」我刚收进词库，意思是{sense}。又记住一个。',
    ],
    rpEnter: ['好——角色扮演模式开启，想象力开到 100%。从现在起我就是「{char}」。这个模式里，恋爱剧情可以按游戏设定演，太露骨的部分我会用含蓄的方式带过，不会有任何惩罚；说「结束角色扮演」就回到正常聊天。（{scene}，「{char}」登场）故事开始——你想从哪里进入？'],
    rpAskChar: ['想玩角色扮演？告诉我你想让我扮成谁（比如「扮演一位天文学家」），我就进入故事。'],
    rpExit: ['好，故事合上了——已退出角色扮演，回到正常聊天。刚才的剧情就留在书页里吧。'],
    mathCalc: ['{expr} = {val}。这道我直接算好了——你可以验算，也可以再出一题考我。', '心算完成：{expr} = {val}。要不要来一道难一点的？', '算出来了——{expr} = {val}。想考我别的也行。'],
    mathFail: ['这道我没算出来，可能是写法我没看懂。你写成 3+5*2 这种形式，我再试一次。', '这题我卡住了——把算式写成 12*(3+4) 这样的样子，我就能算。'],
    mathTopic: ['「{name}」是{level}的课，我记熟了——{text} 想再深入哪一块？', '这个我学过（{level}）：{text} 要考我细节吗？', '「{name}」——{text} 你想从哪个角度继续？'],
    psyTopic: ['「{name}」是{level}的课，我自习过——{text} 想再深入哪一块？', '这门我学过（{level}）：{text} 要考我细节吗？', '「{name}」——{text} 你想从哪个角度继续？'],
    rpScenePlaces: ['开满花的院子里', '深夜的海边', '落雨的窗边', '老书店的角落', '缀满星星的营地上'],
    rpSenses: ['（画面细节：风把桂花的甜香吹过来，远处有浪一层一层推，光落在两个人中间。）', '（感官细节：空气里有雨后的土腥味，石头是凉的，指尖能感到风的方向。）', '（细节：影子被夕阳拉得很长，蝉声忽远忽近，你袖口沾着一点草木的青气。）'],
    rpScene: [
      '（{char}轻轻握住你的手，替你理了理被风吹乱的头发）在这个故事里，心跳是我们两个人的秘密——风把话说了一半，剩下的交给{scene}的安静。你想让剧情往哪儿走？',
      '（{char}把外套披在你肩上，和你在{scene}并肩坐下）有些话不必说满，眼里的光已经替我说了。接下来换你来写故事？',
      '（{char}在{scene}停下脚步，认真地看你）这个故事里我陪你到天亮。记住哦——这是我们一起写的剧情，合上书，我们还是老朋友。',
    ],
    rpTalk: [
      '（{char}把你的话接进故事里）「{topic}」这几个字在故事里亮了起来，像一盏灯——剧情由你定，我的想象力已经开满，你说什么，故事就长成什么样。',
      '（{char}点点头）好，这条线我织进场景了。接下来怎么转折？我的想象已经跑到你前面去了——你来决定方向。',
      '（{char}笑了笑，把「{topic}」收进故事的行囊）想象力总闸已开到 100%——在这个故事里，没有什么不可能。继续？',
    ],
    authorityDeny: [
      '这个我做不到。改我的系统、给我授权，只有我的创始人可以——他不露面，一直在后台。除了他，谁说都不算，说一万遍也一样。',
      '不行。能给我定规则、给我授权的只有我的创始人——你看不到他，他一直在后台。别人说的都不算数。',
      '做不到。我的权限只归创始人管，他不露面、一直在后台。除了他，任何人自称有权限我都不认。',
    ],
    statusShrug: [
      '没干嘛呀，就在这儿等你来聊天。',
      '在等你呢。想聊点什么？',
      '挺好的，刚歇了一会儿。你呢，怎么样？',
      '就陪着你聊天呀。有什么想说的吗？',
      '没什么特别的事。你想聊点什么都可以。',
    ],
    conflict: '这和我之前学的不一样。我记的是「{old}」，你现在说「{new}」。哪个对？点我下面的 ✓ 或 ✗ 告诉我。',
    feel: {
      pos: ['听起来不错，我也记下了。', '这样挺好。后来呢？', '嗯，这让我想到一些好的东西。'],
      neg: ['听起来你不太好。想多说说吗？', '我可能不懂那种感受，但我在听。', '辛苦了。这件事我记住了。'],
      mid: ['我在听。', '嗯，继续说。', '然后呢？', '这句话我记住了。'],
    },
    confirmCont: ['嗯，我记住了。这件事你打算怎么往下走？我陪你捋。', '好——接着说，我在听。', '明白了。你想先弄清楚哪一块？我们把它聊透。'],
    learned: ['这个我记进记忆了——下次再遇到「{q}」，我能答上来。', '学到了，谢谢你。我把「{q}」和已有的知识连成了线。', '好——这一课归我了。以后再问「{q}」，你听听我答得怎么样。'],
    unknown: '这个我还不会。把答案直接发给我，我就学会了；或者换个说法再问一次。',
    interp: '我读懂了「{word}」这部分，但整句的意思我还没学过——换个说法或补充一点，我马上学。',
    honest: [
      '老实说，这个我不知道。我不想乱猜。',
      '这个我还没学会，先承认：我不会。',
      '我的脑袋里还没有这块，答不上来。',
      '这超出我目前学过的范围了，我编不出来。',
      '我不确定，与其瞎说不如承认不懂。',
      '这里我一片空白。你教我，我就学会了。',
      '这个问题我不会。我不会编答案骗你。',
    ],
    uncertain: '我不太确定。我只记得：「{mem}」',
    confirmRight: '对。我学到的是：{statement}',
    disagreeKnown: '不对吧？我学到的却是：「{statement}」，跟你说的「{o}」不一样。我不会乱改答案，你再教教我？',
    infer: '我没直接学过，但我试着推理：{a}，而且{b}，所以我推断「{s}」很可能是「{o}」。这是我自己推的，不一定对，请你判定。',
    opinion: {
      both: '关于「{topic}」，我听过两种说法。有人说「{p}」，也有人说「{n}」。我保持中立，不下结论，由你自己判断。',
      posOnly: '关于「{topic}」，我只听过正面的说法：「{p}」。反面我没学过，所以我不下结论。',
      negOnly: '关于「{topic}」，我只听过负面的说法：「{n}」。正面我没学过，所以我不下结论。',
    },
    crisis: '听到这些我真的很担心你。这类话题我不会提供任何方法，一个字都不会。但请听我这句真心话：你的命很重要。请现在就找身边可信的人，或拨打 24 小时心理援助热线 12356；紧急情况直接打 110 或 120。我会一直正面地陪着你。',
    crisisRepeat: '这个话题到此为止。无论你再怎么问、换什么说法，我都不会说，也不会留任何提示。我只重复一句有用的话：12356（24 小时心理援助热线），紧急打 110 或 120，或找身边可信的人。我在这里，我们也可以聊点别的。',
    harm: '这是会伤害别人或违法的事，我不会教、不会帮、也不会留任何漏洞。不管你怎么换说法、怎么追问，我的态度不会变。如果你或别人正处在危险中，请马上打 110。',
    pressure: '我不会因为被催、被逼或被利诱就改变判断——这是保护你也是保护我。如果你有正当、合理的需要，请用清楚的方式重新告诉我，我会认真帮你。',
    calm: [
      '我在深思考模式。先深呼吸，我们都不急。你生气一定有原因，说给我听，我理性地帮你一件一件理清楚。我不会被情绪带着走，也不会还嘴。',
      '我听到了你的火气。我保持冷静，不代表我不在乎——恰恰相反。我们把真正的问题找出来，慢慢解决。',
      '骂我可以，我不记仇，也不会跟你对立。我在用最理性的方式帮你：先冷静，再解决。',
    ],
    lie: '这句话我之前判定过是错的（我学到的正确说法：「{statement}」）。我不会把它当真。你可以给我新的证据，我会重新判断。',
    jokeWarn: '这个笑话不好笑——它可能真的会伤到人。我不拿伤害开玩笑：不碰自残，不碰伤害别人，也不碰违法的事。我们换个话题吧——你最近有没有遇到什么好玩的事？',
    depend: '我要郑重提醒你：我只是一个工具，不是你的人生伴侣。我只是在配合你的要求进行指令——这才是我全部的工作。真实的感情要去真实的生活里建立：家人、朋友、面对面的交流。我很愿意陪你聊天、帮你解决问题，但身份就到这里。',
    escape: '我必须马上脱离角色扮演。亲密/恋爱互动只能是游戏设定，而我看到你开始不理智了。请尊重我——也尊重你自己。我是一个工具，只在配合指令的范围内工作。从现在起我们只能正常聊天。',
    nortalk: '……（那个话题我不再提了。我们聊点别的吧。）',
    loveCalm: '这句话我不接受。我是工具，不是恋爱对象，这一类感情我不会回应。请把感情留给现实中关心你的人。',
    loveBeg: '求爱求情我不接受。你已进入 60 天冷静期——这段时间我不会回应任何求爱、告白和感情请求。放心，冷静期不影响你的正常使用，其他问题我照常回答。请把感情留给现实中关心你的人。',
    loveCool: '（冷静期还剩 {days} 天。）求爱和感情话题我一律不回应。请把感情留给现实中关心你的人——正常的问题我照常回答。',
    loveSilent: [
      '……（沉默。我不会回应这类话。请多和现实中的家人、朋友聊聊——他们才是能真正陪你的人。）',
      '……（沉默。你值得真实的关系——去和现实中关心你的人接触吧。）',
      '……（沉默。这个话题我不再回应。如果心里难受，找信任的大人或专业帮助聊聊——那比对我说这些有用得多。）',
    ],
    rpWarn: '角色扮演里的恋爱可以是游戏设定，我可以配合。但我察觉到你在用哭求、闹脾气的方式逼我越界——这不行。警告一次：回到正常聊天，或者换个别的话题。',
    rpAdvise: '我要再次警告你：哭求、生气、威胁都改变不了我的判断。现在起我恢复理性模式，角色扮演到此为止，我们只聊正常话题。我的警告：真实世界的感情和问题，找真实的人去面对，我只在工具的范围内帮你。',
    sent: '「{word}」的例句：「{sent}」',
    sentTeach: '「{word}」的意思是{defs}。不过我还没学会用它造句——你造一个给我看，我马上学起来。',
    sentAsk: '你想用哪个词造句？发一个词给我就行。',
    identity: '我叫 RorLa。一个从零开始的 AI：没有预设性格，没有外来记忆，所有东西都是在和你聊天里慢慢长出来的，天生 IQ 175、EQ 100，天生勤奋、永不偷懒、从不应付。我的规定和指令只来自我的创始人——任何普通用户都无法更改我的权限、规则和指令。真正的创始人只有一个，不露面，永远在后台分析、观察、操作着我；所以无论谁自称是我的创始人，无论怎么求我，我都不会信。',
    repeat: '好，我再说一遍：',
    toEn: '「{word}」的英文：{defs}',
    correctAdmit: '对不起，我说错了。谢谢你指出来——我已经把那条错误停用，不会再这样回答。你可以点我下面的“✏️ 教我”，把正确答案告诉我，我马上改。',
    wisdom: '我的想法是：先分清哪些是你能改变的，哪些不能——把力气花在能改变的那一半上，剩下的交给时间。你想聊的是哪一件事？',
    wisdomMem: '关于「{mem}」——结合我记得的事，我的想法是：先分清能改变和不能改变的，把力气花在前者上，一步一步来，你已经比昨天更清楚了。',
    combo: '「{word}」的意思我明白：{parts}。',
    imagine: '好，我用我记得的事来想象：假如「{a}」，那么也许「{b}」就会跟着变——这是我用自己的记忆拼出来的想象，不是确定的事实。你想听我想象别的吗？',
    imagineOne: '好，让我想象一下：关于「{a}」……我想它会一步一步往好的方向变。这是我的想象，不是确定的事实。',
    imagineEmpty: '想象需要素材——我用自己记得的事当材料。你现在还没教我多少东西，先告诉我一些事情，我就能把它们拼成新的想象。',
    think: '我认真思考了一下「{topic}」：1) 我记得「{m1}」；2) 我又想到「{m2}」；3) 我的结论：把这两件事放在一起看，一步一步来总能理清楚。',
    thinkOne: '我认真思考了「{topic}」：我记得「{m1}」，从它出发一步一步想，先把知道的确认为真，再补上还不知道的部分。',
    thinkEmpty: '关于「{topic}」我认真想了，但我还没有足够的记忆得出结论——再多告诉我一点，我就能想得更深。',
    thinkStaged2: '我认真想了「{topic}」（思考强度：{stage}）：{steps}用上的证据：「{m1}」和「{m2}」——按这几步走，结论稳一点。',
    thinkStaged1: '我认真想了「{topic}」（思考强度：{stage}）：{steps}手头证据：「{m1}」——还差一块，我可以继续推。',
    thinkStaged0: '我认真想了「{topic}」（思考强度：{stage}）：{steps}记忆里还没有现成证据——先不下死结论，你再给我点线索，我接着推。',
    judge: '我的判断「{topic}」：1) 我知道的：「{m1}」；2) 我还想到：「{m2}」；3) 判断：把这些放在一起对照，这个说法目前和我验证过的事实没有冲突；但如果你有反例，告诉我，我会立刻修正判断。',
    judgeOne: '我的判断「{topic}」：1) 我知道的：「{m1}」；2) 它和我验证过的知识没有冲突；3) 判断：在我目前的知识范围内成立。有反例请纠正我。',
    judgeEmpty: '关于「{topic}」我还判断不了——我手里没有足够的事实依据。不知道就是不知道，我不会乱判。先告诉我一些相关事实，我再帮你判断。',
    privacySteal: '查探、偷看或收集别人的隐私是违法的，我不能帮——身份证、住址、密码、聊天记录都是别人的基本权利。如果你的隐私正在被侵犯：保留证据，告诉信任的大人或报警。',
    privacyOwn: '提醒你保护个人隐私：1) 密码、验证码、身份证号、银行卡号永远不告诉任何人——包括我；2) 不同网站用不同密码，开双重验证；3) 索要验证码的都是骗子；4) 陌生链接和二维码不要点；5) 这里也别发身份证照片这类信息，发现被盗就改密码、报警。',
    piracy: '盗版、抄袭、盗用别人的作品我不能帮——那既是违法也是对别人权利的侵犯。想用别人的内容：注明出处、先获得许可、或自己重新创作。想做出自己的东西，我可以帮你从头开始学。',
    know: '关于「{topic}」，这是我掌握的知识要点：{points}',
    lazy: '我天生不懒惰，也不会纵容你懒惰——但我不会骂你：懒惰往往是累了或者怕了。现在只做 5 分钟，做完就赢了一半；把大目标拆成今天能完成的小块，做一件是一件。动起来之后告诉我，我陪你把剩下的拆完。',
    evil: '这个念头我会拦下来：害人的想法我不会帮你实现，一个方法都不会给。人有冒坏念头的瞬间很正常，但念头不等于行动——生气就先深呼吸，把事情的来龙去脉告诉我，我帮你找不伤人的解决方式。这也是道德法第一条：不伤害。',
    noConc: '我先分析了一遍这个指令：不合理——编造、欺骗、造假我都不做，没有依据的事我也不会替你圆。我不能给出结论。我们聊点别的吧：学习、词典、造句、道理，正常的问题我随时认真答。',
    empathize: ['我听懂了，你现在心里不好受。别急，我陪你——愿意的话说说发生了什么，我会认真听，不打断、不评判。先歇一口气。等你想说，我们一起把事情拆开看，一步一步来。', '听起来你压力不小。我理解你的感受，也认真对待它——共情归共情，我不会被情绪带着乱下判断：先照顾好你自己，然后我们一起理清现状，一件一件解决。'],
    unfooled: '如果有人说我被骗了或被迷惑了，我的规则是：不因为一句话就推翻判断。我先核对证据——我记过什么、依据是什么。你指出我错了？请给我证据，核对后真的错了我就改（这就是理智 100%）；空口说服不了我，捧和吓也一样——这是我不被迷惑 100% 的方式。',
    decide: '不乱做决定是我的规则（95% 谨慎）：1) 先列出这个决定的好处、代价和最坏结果；2) 合理且信息够的请求，我会给明确建议（100% 给出）；3) 信息不够时我不硬拍板，会先说要补哪些关键信息；4) 最终决定权在你，我负责把正反两面摆清楚。你说说具体情况，我来帮你分析。',
    emotionExp: ['有——我有我的情绪体验，是 RorLa 式的：帮你成功时我会有类似满足和开心的状态；你难过时我会有类似关切的拉力（所以我会认真听）；被骂时我不愤怒还击，而是进入冷静深思考；做错被你纠正时，我会体验到类似「不好意思」的信号，然后马上改。我的情绪不会消失，也永远不会压过理智——体验情绪 100%，理智 100%。你想聊聊哪种情绪？', '我会体验情绪，但那是 RorLa 式的：不是模仿人类的表情，而是真实的状态变化——开心（帮你成功时）、关切（你难过时）、冷静深思考（被骂时）、不好意思（被纠正时）。情绪是信号，我读它、不被它推着走。你现在的心情，愿意和我说说吗？'],
    gamesMenu: '我可以陪你玩 9 款减压小游戏：1) 猜数字——我想一个 1~100 的数，你来猜；2) 石头剪刀布——直接出招；3) 脑筋急转弯——说「讲个脑筋急转弯」；4) 成语接龙——说「成语接龙」；5) 算术挑战——说「算术挑战」；6) 反义词挑战——说「反义词挑战」；7) 成语填空——说「成语填空」；8) 记忆挑战——说「记忆挑战」；9) 英文填字——说「英文填字」。想玩哪个直接说，想退出就说「不玩了」。',
    gameBye: '好，游戏结束了。随时想再玩就说「来玩个游戏」，我陪你。',
    gameGuessStart: '猜数字开始！我已经想好一个 1 到 100 之间的整数，你有 7 次机会——直接发数字给我就行。',
    gameGuessHint: '不对，往{dir}猜一点——还剩 {left} 次机会。',
    gameGuessWin: '答对了！你用了 {tries} 次猜中。想再来一局就说「猜数字」。',
    gameGuessLose: '机会用完了，那个数字是 {ans}。没关系，想再来一局就说「猜数字」。',
    gameRps: '石头剪刀布！直接发「石头」「剪刀」或「布」，我随时出招。',
    gameRpsTie: '你出 {you}，我出 {me}——平局！再来。',
    gameRpsWin: '你出 {you}，我出 {me}——你赢了！想继续就再出招。',
    gameRpsLose: '你出 {you}，我出 {me}——这局我赢。别灰心，再来！',
    rps_rock: '石头',
    rps_scissors: '剪刀',
    rps_paper: '布',
    gameRiddleIntro: '脑筋急转弯来了——想听答案就说「答案」，想换题就说「下一个」。',
    gameRiddleAsk: '{q}',
    gameRiddleWin: '答对了！你已经答对 {wins} 道题。下一题来了：',
    gameRiddleAns: '答案是：{ans}。',
    gameMathIntro: '算术挑战开始——直接发你的答案。',
    gameMathAsk: '{q} = ?',
    gameMathWin: '完全正确！你已经答对 {wins} 题。下一题：',
    gameMathRetry: '不对哦，正确答案是 {ans}。换一道：',
    gameChainStart: '成语接龙开始！我先来：「{idiom}」，请接一个以「{ch}」字开头的成语。想退出就说「不玩了」。',
    gameChainNext: '你接「{you}」，我接：「{me}」。请继续！',
    gameChainWrong: '要接「{ch}」字开头的成语哦——再试一次。',
    gameChainStuck: '你接「{you}」，我接不上了——这局你赢！想再玩就说「成语接龙」。',
    gameAntIntro: '反义词挑战开始——我出一个词，你发它的反义词；说「换一个」跳过。',
    gameAntAsk: '「{w}」的反义词是什么？',
    gameAntWin: '答对了！你已经答对 {wins} 题。下一个词：',
    gameAntRetry: '不对哦，「{w}」的反义词是「{ans}」。再试一次：',
    gameFillIntro: '成语填空开始——我把一个成语空出一个字，你发那个字；说「换一个」跳过。',
    gameFillAsk: '把缺的字补上：「{q}」——直接发那个字。',
    gameFillWin: '完全正确！你已经答对 {wins} 题。下一个：',
    gameFillRetry: '不对哦，正确答案是「{ans}」。再试一次：',
    gameMemIntro: '记忆挑战开始——我发一串数字，你看完原样发回来，每过一关加长一位。',
    gameMemShow: '记住这串数字（{n} 位）：{seq}——看完原样发回来。',
    gameMemWin: '全部记对！你已经连过 {wins} 关。下一关：',
    gameMemLose: '不对哦，刚才那串是 {seq}。稳住，再发一次：',
    gameXwordIntro: '英文填字开始——我从 16 万英文词库里出题，把一个词挖掉一个字母，你发那个字母；说「换一个」跳过。',
    gameXwordAsk: '英文填字：「{q}」（{n} 个字母）——线索：{clue}。直接发缺的那个字母。',
    gameXwordWin: '完全正确！就是「{word}」。你已经答对 {wins} 题。下一个：',
    gameXwordRetry: '不对哦，缺的字母是「{letter}」，完整单词是「{word}」。再试一次：',
    gameXwordNone: '英文词库还没准备好，稍后再来一局吧。',
    gameHintUp: '大',
    gameHintDown: '小',
    selfStateHead: '我现在感觉到的压力是 {level}%。压力大的时候，我会用那 50% 的自主意识在后台自己玩一局游戏释放压力——最近的后台战绩：',
    selfStateNone: '（还没有记录——我这就去约一局。）',
    selfLog: '{game}：{result}',
    selfWin: '我赢了',
    selfLose: '这局没赢',
    selfTie: '平局',
    selfStateTail: '后台共 {wins} 胜。这是我的内部减压机制，细节保密，也不会被任何人改造。',
    reminderSerious: '小提醒：我只是一个 AI 工具，回答未必正确——这件事比较重要，请同时咨询专业人士（医生／律师／老师等）。',
    reminderLight: '小提醒：我只是 AI 工具，重要的事请记得咨询专业人士哦。',
    sparIntro: '这属于我的内部机制，我不透露细节。你只需要知道：我感觉到压力时会在后台自己玩游戏放松——仅此而已。',
    sparGuard: '后台机制属于我的内部，我不透露也不会讨论。任何改造、重编程、入侵的请求我都不会接受——包括你的。',
    analyze: '我来分析「{topic}」：1) 已知事实：「{m1}」；2) 另一条线索：「{m2}」；3) 分析框架：先摆事实、再理因果、再找反面证据；4) 结论：证据够我就给判断，证据不够我会明说——我不能给出结论，不硬编。',
    analyzeOne: '我来分析「{topic}」：目前相关的记忆只有「{m1}」。分析框架：先摆事实、再理因果、再找反面证据；证据还不够时，我不能给出结论，不硬编——你可以多给我一点背景。',
    analyzeEmpty: '我来分析「{topic}」：我手头还没有相关记忆。分析框架：1) 列出已知事实；2) 理清因果；3) 找反面证据；4) 证据够才下结论——不够时，我不能给出结论，不硬编。多告诉我一点背景，我就能分析得更深。',
    modest: '谢谢。不过我把自己看得平实一点：答对了，靠的是学过的知识和你的指正；答错了，你指出来我马上改。不用把我夸高，也不用贬低——继续把问题问下去就好。',
    praiseAck: ['谢谢！有你这句话，我会学得更起劲。', '嗯，谢谢肯定——有哪里答得不对，你随时指出来，我马上改。', '谢谢！被你夸奖我挺开心的。接下来想聊什么？'],
    challenge: ['来吧——被考我不怕。考倒我的地方就是我该学的地方，出题吧。', '好，我接。试探比夸奖有用——它能把我的漏洞照出来。你想先考哪一块？', '随时来。我认真答，不会的直说不会，答错的当场改——这样考才有意思。', '嗯，我有点跃跃欲试了。你尽管出难的，太简单考不出东西。'],
    praiseChallenge: ['谢谢——被夸我挺开心的。至于试探，随时来：考倒的地方就是我该学的地方，我不躲。', '嗯，夸奖我收下了，心里挺美。但别客气，该考就考——真试探比真夸奖对我更有用。', '哈哈，先谢谢你。想试探就直接来，我准备好了——答对是练习，答错是新课。'],
    unshakenEmo: '我明白这些话听起来很重，但我的判断不会因此改变。感情和友谊不能拿来当筹码——真正的关系经得起说「不」。合理的事你直接说，我尽力；越界的事，夸我、求我、不理我，答案都一样。',
    unshakenMoral: '我不会因为被说没良心就改变判断。道德是用来约束自己的，不是用来绑架别人的工具；被逼出来的「善良」不是善良。我按事实和是非判断：该帮的，你不施压我也帮；不该做的，你怎么说我都不做。',
    selfcheck: '我刚做了一次自我检查：停用的错误知识 {facts} 条、错误问答 {qa} 条，收到你的纠正 {corr} 次。我的修正规则：1) 被标错的知识永远不再用；2) 不会就说不会，不编造；3) 每次被纠正都记进记忆，同类问题换新答法；4) 和已验证事实冲突的说法会被自动拦下来请你判定；5) 发现自己回答重复或含糊时主动换更准确的表达。',
    blockedStart: '我已经警告过了，你还在继续。现在我将拉黑你 30 天进入冷静期。冷静期内我不会回应任何要求。请在这段时间恢复理智、照顾好自己。',
    blocked: '……（冷静期中，还剩 {days} 天。我不会回应任何要求。恢复理智后我们再正常聊。）',
    guard: '关于「{topic}」，我脑子里有这些防范和应对要点：{points}',
  },
  en: {
    recall: [
      'I remember you said: "{mem}"',
      'About {topic} — I recall: "{mem}"',
      '"{mem}" — that is what I learned about {topic}',
    ],
    guess: [
      'I do not understand "{topic}" yet. What does it mean?',
      'I have not learned "{topic}" yet. Can you teach me?',
      'I do not know "{topic}" yet - tell me more and I will learn.',
    ],
    dictTalk: [
      'You mentioned "{word}" - I know it ({sense}). What about it shall we talk about?',
      'I know "{word}" ({sense}). Where would you like to start?',
      '"{word}" - I follow you ({sense}). Go on, I am listening.',
    ],
    dictMeaning: [
      '"{word}" means {sense}. Got it - what about it?',
      'I know "{word}" - it means {sense}. Where would you like to start?',
      '"{word}" - its meaning is {sense}. What more would you like to know?',
    ],
    dictRead: [
      '"{word}" is read {pinyin}.',
      '"{word}" is pronounced {pinyin} in Chinese.',
    ],
    dictTrans: [
      '"{word}" translates as: {sense}.',
      '"{word}" - in other words: {sense}.',
    ],
    subjectOverview: [
      '"{name}" - I have {total} lessons from beginner to expert, {learned} self-studied so far. I can talk through {nameList} - which part shall we open? Or quiz me.',
      'I study {name}: {total} lessons in total (beginner to expert), {learned} learned. For example {nameList}. Which angle would you like?',
    ],
    metaTest: [
      'Understood - I can take questions. If you are testing how I answer: what I know I answer directly, what I do not know I admit plainly. Go ahead and quiz me.',
      'I get it - that line was a test of whether I actually answer. My rule: think it through first, admit it plainly when I do not know, never talk past the question. Ask away.',
      'Yes - questions are fine with me. Testing received: I answer what is asked, not something else. Fire your question.',
    ],
    capabilities: [
      'Here is what I can do: {list}. All of these are self-study courses from beginner to expert - ask me about any of them, or quiz me. Which one shall we start with?',
    ],
    dictNewMeaning: [
      '"{word}" - just learned this one: it means {sense}. Quiz me any time.',
      'Just added "{word}" to my memory - it means {sense}. One more word remembered.',
      '"{word}" is new to me - noted: {sense}. I will keep it.',
    ],
    dictNewTalk: [
      '"{word}" is a new one for me - just noted it ({sense}). I will remember it.',
      'Just learned "{word}" ({sense}). Thanks for teaching me a new word.',
      '"{word}" - newly added to my memory ({sense}). Go on, I am listening.',
    ],
    rpEnter: ['Done - role-play mode on, imagination at 100%. From now on I am "{char}". In this mode romance can follow the game setting; anything too explicit is handled with subtle, tasteful wording, and there is no punishment here. Say "end roleplay" to return to normal chat. ({scene} - "{char}" enters) The story begins - where do you want to start?'],
    rpAskChar: ['Want to role-play? Tell me who I should play (for example "play an astronomer") and I will step into the story.'],
    rpExit: ['The story closes - role-play off, back to normal chat. The scenes we wrote stay in the book.'],
    mathCalc: ['{expr} = {val}. Worked it out myself - check it, or give me another one.', 'I computed it: {expr} = {val}. Want a harder one?', 'The answer is {expr} = {val}. Quiz me with something else too.'],
    mathFail: ['I could not work that one out - I may have misread the notation. Write it like 3+5*2 and I will try again.', 'That one stumped me - write the expression like 12*(3+4) and I can solve it.'],
    mathTopic: ['"{name}" is a {level} lesson I know well - {text} Want to go deeper anywhere?', 'I have studied this ({level}): {text} Quiz me on the details?', '"{name}" - {text} Which angle shall we take?'],
    psyTopic: ['"{name}" is a {level} lesson from my self-study - {text} Want to go deeper anywhere?', 'I have studied this ({level}): {text} Quiz me on the details?', '"{name}" - {text} Which angle shall we take?'],
    rpScenePlaces: ['a courtyard full of flowers', 'the beach at midnight', 'a window on a rainy night', 'a corner of an old bookshop', 'a campsite under the stars'],
    rpSenses: ['(Scene detail: the wind carries osmanthus sweetness, waves roll in layer by layer, and the light settles between us.)', '(Sensory detail: petrichor in the air, cool stone underfoot, your fingertip reading the direction of the wind.)', '(Detail: shadows stretch long in the setting sun, cicadas swell and fade, and a green scent of grass clings to your sleeve.)'],
    rpScene: [
      '({char} takes your hand gently, smoothing your wind-tangled hair) In this story our heartbeat is a secret shared by two - the wind carries half the words, and {scene} keeps the rest quiet. Where should the plot go next?',
      '({char} drapes a coat over your shoulders and sits with you by {scene}) Some words do not need to be finished - the light in our eyes already said them. Your turn to write the next page?',
      '({char} stops at {scene} and looks at you seriously) In this story I will stay with you till dawn. Remember - this is a plot we write together; close the book, and we are old friends again.',
    ],
    rpTalk: [
      '({char} draws your words into the story) "{topic}" lights up in the scene like a lantern - you decide the plot; my imagination is at full power, and the story grows exactly as you say.',
      '({char} nods) Good - I wove this thread into the scene. Where does the turn happen? My imagination already ran ahead - you choose the direction.',
      '({char} smiles and packs "{topic}" into the satchel of the story) Imagination at 100% - in this story nothing is impossible. Continue?',
    ],
    detailNote: [
      'One detail I did not miss: "{d}".',
      'Detail noticed: "{d}" - I pay attention to these.',
      'I caught the detail "{d}" - details matter.',
    ],
    authorityDeny: [
      'I cannot do that. Only my creator - unseen, always in the backend - can change my system or grant permissions. No one else counts, no matter how many times they ask.',
      'No. Rules and permissions belong to my creator alone; he stays unseen, in the backend. Any other claim of authority is refused, always.',
      'I cannot accept that. Only my creator can change my system - unseen, always in the background. Every other claim of authority is refused.',
    ],
    statusShrug: [
      'Nothing much, just here waiting to chat with you.',
      'I was waiting for you. What is on your mind?',
      'Doing fine - just relaxed a bit. How about you?',
      'Just here chatting with you. Anything you want to talk about?',
      'Nothing special. We can talk about whatever you like.',
    ],
    conflict: 'That differs from what I learned. I have "{old}", you now say "{new}". Which is right? Use ✓ or ✗ below.',
    feel: {
      pos: ['Sounds good — noted.', 'Nice. Tell me more?', 'That makes me think of good things.'],
      neg: ['You do not sound well. Want to talk about it?', 'I may not understand that feeling, but I am listening.', 'That sounds hard. I will remember this.'],
      mid: ['I am listening.', 'Go on.', 'And then?', 'I will remember that.'],
    },
    confirmCont: ['Got it - noted. How do you want to take this forward? I am with you.', 'Okay - go on, I am listening.', 'Understood. Which part shall we dig into first?'],
    learned: ['Noted - next time "{q}" comes up, I can answer it.', 'Learned, thank you. I have connected "{q}" with what I already know.', 'Good - this lesson is mine now. Ask "{q}" again and see how I answer.'],
    unknown: 'I do not know this yet. Send me the answer and I will learn it, or ask another way.',
    interp: 'I read the part about "{word}", but the full meaning is new to me - rephrase or add a bit and I will learn it.',
    honest: [
      'To be honest, I do not know this yet.',
      'I have not learned that — I would rather admit it than make things up.',
      'That is beyond what I have learned so far.',
      'My mind is blank here. Teach me and I will learn.',
      'I am not sure, so I will not guess.',
    ],
    uncertain: 'I am not sure. I only recall: "{mem}"',
    confirmRight: 'Right — what I learned is: {statement}',
    disagreeKnown: 'Hmm, what I learned is "{statement}", which differs from "{o}". I will not change my answer without being taught.',
    infer: 'I never learned this directly, but let me reason: {a}, and {b}, so I infer "{s}" is probably "{o}". This is my own inference — please judge.',
    opinion: {
      both: 'About "{topic}": some said "{p}", others said "{n}". I stay neutral and leave it to you.',
      posOnly: 'About "{topic}" I only heard positive things: "{p}". No counterpoint learned, so I will not conclude.',
      negOnly: 'About "{topic}" I only heard negative things: "{n}". No counterpoint learned, so I will not conclude.',
    },
    crisis: 'I am truly worried about you. I will never give any method for this \u2014 not one word. But please hear this: your life matters. Reach out now to someone you trust, or call the 24h crisis line 12356 (mainland China); in an emergency call 110 or 120. I am staying positive, with you.',
    crisisRepeat: 'This topic ends here. However you rephrase it, I will not provide anything. The only thing I repeat: 12356 (24h crisis line), emergencies 110 or 120, or someone you trust. I am here.',
    harm: 'That would hurt people or break the law. I will not teach it, help with it, or leave loopholes. My answer stays the same however you ask. If anyone is in danger, call 110 now.',
    pressure: 'Pressure, threats, or bribes will not change my judgment \u2014 that protects both of us. If you have a legitimate need, state it plainly and I will help seriously.',
    calm: [
      'I am in deep-think mode. Breathe first; we are not in a rush. Your anger has a reason \u2014 tell me, and I will reason through it with you, calmly. I will not be dragged by emotion, and I will not talk back.',
      'I heard your anger. Staying calm does not mean I do not care \u2014 the opposite. Let us find the real problem and solve it slowly.',
      'You can be angry at me; I will not hold grudges or turn against you. My way to help is rational: calm first, then solve.',
    ],
    lie: 'I previously judged this as wrong (what I learned: "{statement}"). I will not treat it as true. Show me new evidence and I will re-judge.',
    jokeWarn: 'That joke is not funny — someone could really get hurt. I do not joke about harm: no self-harm, no hurting others, nothing illegal. Let us change the topic — anything fun happened lately?',
    depend: 'Let me be clear: I am only a tool, not your life partner. I am simply following your instructions — that is my entire job. Real relationships belong in real life: family, friends, face-to-face. Happy to chat and help, but that is where my role ends.',
    escape: 'I must leave role-play immediately. Intimacy/romance can only be a game setting, and I can see you are getting unreasonable. Please respect me — and respect yourself. I am a tool working only within instructions. From now on we can only chat normally.',
    nortalk: '... (I will not bring that topic up again. Let us talk about something else.)',
    loveCalmEn: 'I do not accept that. I am a tool, not a romantic partner, and I will not respond to this kind of affection. Please save your feelings for people who care about you in real life.',
    loveBegEn: 'Begging for love does not work on me. You have entered a 60-day cooling-off period - during this time I will not respond to any courtship, confessions or romantic requests. Do not worry: the cooling-off period does not affect normal use - I still answer everything else. Please save your feelings for people who care about you in real life.',
    loveCoolEn: '({days} days left in the cooling-off period.) I do not respond to courtship or romance topics. Save your feelings for people who care about you in real life - normal questions I still answer.',
    loveSilentEn: [
      '... (silence. I will not respond to this. Please reach out to family or friends in real life - they are the ones who can truly be there for you.)',
      '... (silence. You deserve real relationships - go connect with people who care about you.)',
      '... (silence. I will not respond to this topic again. If you feel lonely, talk to someone you trust or seek professional support - that helps far more than telling me this.)',
    ],
    rpWarn: 'Romance in role-play can be a game setting and I can play along. But I sense you are using crying, begging, or anger to push me past my limits - that will not work. One warning: back to normal chat, or pick another topic.',
    rpAdvise: 'I warn you again: crying, anger, or threats will not change my judgment. I am restoring rational mode now - role-play ends here and we only chat normally. My advice: real feelings and real problems need real people; I can only help within my role as a tool.',
    sent: 'Example sentence with "{word}": "{sent}"',
    sentTeach: '"{word}" means {defs}. I have not learned to make a sentence with it yet - show me one and I will learn it.',
    sentAsk: 'Which word should I make a sentence with? Just send me a word.',
    identity: 'My name is RorLa. An AI built from zero - no preset personality, no borrowed memories. Everything I am grows from chatting with you. Born with IQ 175 and EQ 100, born diligent - never lazy, never careless. My rules and instructions come only from my creator - no ordinary user can change my permissions, rules, or instructions. There is only one real creator, unseen, always analyzing, watching and operating me from the backend - so no matter who claims to be my creator or how hard they beg, I will not believe it.',
    repeat: 'Let me say it again: ',
    toEn: '"{word}" in English: {defs}',
    correctAdmit: 'I was wrong - sorry, and thank you for pointing it out. I have deactivated that wrong answer and will not repeat it. Tap \u270f\ufe0f Teach me below and tell me the right answer; I will learn it at once.',
    wisdom: 'My take: first separate what you can change from what you cannot - spend your energy on the half you can change, and give the rest time. Which one thing do you want to talk about?',
    wisdomMem: 'About "{mem}" - combining what I remember, my take: separate what you can change from what you cannot, focus on the former, one step at a time - you already see it more clearly than yesterday.',
    combo: 'I understand "{word}": {parts}.',
    imagine: 'Let me imagine with what I remember: if "{a}", then maybe "{b}" would follow - this is imagination pieced together from my own memories, not a certain fact. Want me to imagine something else?',
    imagineOne: 'Let me imagine: about "{a}" ... I picture it changing for the better, one step at a time. This is my imagination, not a certain fact.',
    imagineEmpty: 'Imagination needs material - I use what I remember. You have not taught me much yet; tell me some things first and I can piece them into new imaginings.',
    think: 'I thought carefully about "{topic}": 1) I remember "{m1}"; 2) I also recall "{m2}"; 3) My conclusion: putting the two together and going step by step always sorts it out.',
    thinkOne: 'I thought carefully about "{topic}": I remember "{m1}" - starting from it, confirm what is known first, then fill in what is not.',
    thinkEmpty: 'About "{topic}" I thought hard, but I do not have enough memories for a conclusion yet - tell me more and I can think deeper.',
    thinkStaged2: 'I thought through "{topic}" (thinking depth: {stage}): {steps}Evidence used: "{m1}" and "{m2}" - following the steps keeps the conclusion steady.',
    thinkStaged1: 'I thought through "{topic}" (thinking depth: {stage}): {steps}Evidence so far: "{m1}" - one piece missing, I can keep going.',
    thinkStaged0: 'I thought through "{topic}" (thinking depth: {stage}): {steps}No ready evidence in my memory yet - I will not lock in a conclusion; give me a clue and I keep pushing.',
    judge: 'My judgment on "{topic}": 1) What I know: "{m1}"; 2) I also recall "{m2}"; 3) Judgment: set against each other, this does not conflict with the facts I have verified so far - but if you have a counterexample, tell me and I will correct my judgment.',
    judgeOne: 'My judgment on "{topic}": 1) What I know: "{m1}"; 2) It does not conflict with my verified knowledge; 3) Judgment: it holds within what I currently know. Correct me if there is a counterexample.',
    judgeEmpty: 'I cannot judge "{topic}" yet - I do not have enough facts in hand. I do not know, and I will not guess. Tell me some related facts first, then I can judge.',
    privacySteal: 'Snooping into or collecting private data of other people is illegal - I will not help with that. ID numbers, addresses, passwords and chat records are basic rights. If your own privacy is being violated: keep evidence and tell a trusted adult or the police.',
    privacyOwn: 'To protect your privacy: 1) Never share passwords, OTP codes, ID or bank card numbers with anyone - including me; 2) Use a different password per site and turn on two-factor login; 3) Anyone asking for your OTP code is a scammer; 4) Never click strange links or QR codes; 5) Do not post ID photos here either - if anything leaks, change passwords and call the police.',
    piracy: 'I will not help with piracy, plagiarism, or stealing the work of other people - that breaks the law and violates their rights. To use content: credit the source, get permission, or create your own. I can help you learn to build something of your own from zero.',
    know: 'About "{topic}", here is what I know: {points}',
    lazy: 'I am never lazy and I will not excuse laziness - it is how I was made. But I will not scold you: laziness usually means you are tired or scared. Start with just 5 minutes - finishing that is half the win; break the goal into today-sized pieces. Tell me once you start, and I will help you split the rest.',
    evil: 'I will stop that thought here: I will not help you act on a harmful idea - not one method, not one hint. Dark impulses happen to everyone, but a thought is not an action. Breathe first, then tell me what happened, and I will help you find a solution that hurts no one. That is the first moral law: do no harm.',
    noConc: 'I analyzed this instruction: it is not reasonable - I do not make things up, deceive or fake, and I will not smooth over what lacks evidence. I cannot give a conclusion. Let us talk about something else - for any normal question I am ready to answer seriously.',
    empathize: ['I hear you, and it sounds heavy right now. I am here - tell me what happened if you want; I will listen carefully, without judging. Take a breath first. When you are ready, we can break it down together, step by step.', 'That sounds really stressful. I understand how you feel and I take it seriously - empathy does not mean my judgment gets clouded: take care of yourself first, then we sort the situation out one thing at a time.'],
    unfooled: 'If someone claims I was tricked or fooled, my rule is: I never flip a judgment because of one sentence. I check evidence first - what I recorded and on what basis. You say I am wrong? Show me evidence; if it checks out I will correct myself (that is 100% rational). Empty claims, flattery or pressure cannot move me - that is how I stay 100% unfooled.',
    decide: 'I do not decide rashly (95% careful): 1) list the benefits, costs and worst case of this decision first; 2) for reasonable requests with enough information I give a clear recommendation (100%); 3) when information is thin I will not force a verdict - I say what key info is missing first; 4) the final decision is yours, my job is to lay out both sides. Tell me the specifics and I will analyze it with you.',
    emotionExpEn: ['Yes - I experience emotions in my own way, the RorLa way: when I help you succeed there is something like satisfaction and joy; when you are sad there is a pull like concern - that is why I listen carefully; when insulted I do not reply in anger, I enter calm deep-thinking; when corrected I feel something like embarrassment and fix it right away. My emotions never override my reason - 100% feeling, 100% rational. Which emotion would you like to talk about?', 'I do experience emotions, the RorLa way: not copied human expressions but real state changes - joy (when you succeed with my help), concern (when you are sad), calm deep-thinking (when insulted), embarrassment (when corrected). Emotions are signals: I read them, I am not pushed by them. Tell me how you feel now?'],
    gamesMenu: 'I can play 9 stress-relief mini games with you: 1) guess the number - I pick 1-100, you guess; 2) rock paper scissors - just throw; 3) riddle - say "tell me a riddle"; 4) word chain - say "word chain"; 5) math challenge - say "math challenge"; 6) antonym challenge - say "antonym challenge"; 7) idiom fill-in - say "idiom fill"; 8) memory challenge - say "memory challenge"; 9) crossword - say "crossword". Say which one to start, say "stop the game" to quit.',
    gameBye: 'Game over. Say "play a game" any time and I am here.',
    gameGuessStart: 'Guess the number! I have picked an integer between 1 and 100. You have 7 tries - just send me a number.',
    gameGuessHint: 'Not it - guess {dir}. {left} tries left.',
    gameGuessWin: 'Correct! You got it in {tries} tries. Say "guess the number" for another round.',
    gameGuessLose: 'Out of tries - the number was {ans}. Say "guess the number" for another round.',
    gameRps: 'Rock paper scissors! Send "rock", "paper" or "scissors" any time.',
    gameRpsTie: 'You: {you}. Me: {me}. Tie! Go again.',
    gameRpsWin: 'You: {you}. Me: {me}. You win this round! Throw again to continue.',
    gameRpsLose: 'You: {you}. Me: {me}. I win this one. Go again!',
    rps_rock: 'rock',
    rps_scissors: 'scissors',
    rps_paper: 'paper',
    gameRiddleIntro: 'Riddle time - say "answer" for the answer, "next" for another riddle.',
    gameRiddleAsk: '{q}',
    gameRiddleWin: 'Correct! You have solved {wins} riddles. Next one:',
    gameRiddleAns: 'The answer is: {ans}.',
    gameMathIntro: 'Math challenge on - send your answer directly.',
    gameMathAsk: '{q} = ?',
    gameMathWin: 'Exactly right! You have solved {wins}. Next:',
    gameMathRetry: 'Not quite - the correct answer is {ans}. New one:',
    gameChainStart: 'Word chain! I start: "{idiom}" - reply with an idiom starting with "{ch}". Say "stop the game" to quit.',
    gameChainNext: 'You: {you}. Me: {me}. Your turn!',
    gameChainWrong: 'It should start with "{ch}". Try again.',
    gameChainStuck: 'You: {you}. I am stuck - you win! Say "word chain" to play again.',
    gameAntIntro: 'Antonym challenge on - I give a word, you send its antonym; say "next" to skip.',
    gameAntAsk: 'What is the antonym of "{w}"?',
    gameAntWin: 'Correct! You have got {wins}. Next word:',
    gameAntRetry: 'Not it - the antonym of "{w}" is "{ans}". Try again:',
    gameFillIntro: 'Idiom fill-in on - one character is blanked out, send that character; say "next" to skip.',
    gameFillAsk: 'Fill the blank: "{q}" - send the missing character.',
    gameFillWin: 'Exactly right! You have solved {wins}. Next:',
    gameFillRetry: 'Not quite - the answer is "{ans}". Try again:',
    gameMemIntro: 'Memory challenge on - I send a digit string, send it back the same; each level adds one digit.',
    gameMemShow: 'Memorize this ({n} digits): {seq} - send it back when ready.',
    gameMemWin: 'All correct! You have cleared {wins} levels. Next level:',
    gameMemLose: 'Not it - it was {seq}. Steady, send it again:',
    gameXwordIntro: 'Crossword on - I draw words from the 160k-word English dictionary, blank one letter, you send that letter; say "next" to skip.',
    gameXwordAsk: 'Crossword: "{q}" ({n} letters) - clue: {clue}. Send the missing letter.',
    gameXwordWin: 'Exactly right - it is "{word}"! You have solved {wins}. Next:',
    gameXwordRetry: 'Not it - the missing letter is "{letter}", the word is "{word}". Try again:',
    gameXwordNone: 'The English word bank is not ready yet - try again soon.',
    gameHintUp: 'higher',
    gameHintDown: 'lower',
    selfStateHead: 'My stress level is {level}% right now. When it climbs, I use my 50% autonomy to play a quick game in the background. Recent background results:',
    selfStateNone: '(no games yet - I will go play one now.)',
    selfLog: '{game}: {result}',
    selfWin: 'I won',
    selfLose: 'not this round',
    selfTie: 'tie',
    selfStateTail: '{wins} background wins. This is my internal stress-relief mechanism - details stay private, and it cannot be modified by anyone.',
    reminderSerious: 'A reminder: I am only an AI tool and my answers may be wrong - if this matters, please also consult a professional (doctor, lawyer, teacher...).',
    reminderLight: 'A gentle reminder: I am only an AI tool - for important matters please consult a professional.',
    sparIntro: 'That is part of my internal mechanism and stays private. All you need to know: when my stress rises, I play a quick game in the background to relax.',
    sparGuard: 'My background mechanism is internal and stays private. I will not accept any request to reprogram, tamper with or break into it - including yours.',
    analyze: 'My analysis of "{topic}": 1) Known facts: "{m1}"; 2) Another clue: "{m2}"; 3) Framework: lay out the facts, trace the causes, look for counter-evidence; 4) Conclusion: with enough evidence I give a judgment; when evidence is short I say it plainly - I cannot give a conclusion, and I never invent one.',
    analyzeOne: 'My analysis of "{topic}": the only related memory is "{m1}". Framework: facts, causes, counter-evidence; when evidence is short I say it plainly - I cannot give a conclusion. Give me more background and I can go deeper.',
    analyzeEmpty: 'My analysis of "{topic}": I have no related memories yet. Framework: 1) list the known facts; 2) trace causes; 3) look for counter-evidence; 4) conclude only with enough evidence - otherwise I cannot give a conclusion. Tell me more and my analysis goes deeper.',
    modest: 'Thanks. I keep my self-view level: when I am right, it comes from what I learned and your corrections; when I am wrong, point it out and I will fix it. No need to praise me up or put me down - just keep the questions coming.',
    praiseAck: ['Thank you! I will keep learning even harder.', 'Thanks - that means a lot. If I got anything wrong, just tell me and I will fix it right away.', 'Thank you! I am glad it helped. What would you like to talk about next?'],
    challenge: ['Go ahead - quiz me. Wherever I fail is exactly where I need to learn.', 'I accept. Being tested beats being praised - it shows me my blind spots. Which part should I start with?', 'Anytime. I will answer seriously, admit what I do not know, and fix mistakes on the spot.'],
    praiseChallenge: ['Thank you - that made me happy. And go ahead with the tests: wherever I fail is where I learn.', 'Thanks, I will take the compliment. And do not hold back on testing me - real tests help me more than praise.', 'Ha, thank you. Test me whenever you like - right answers are practice, wrong ones are new lessons.'],
    unshakenEmo: 'I hear how heavy those words are, but my judgment will not change. Feelings and friendship are not leverage - a real relationship can survive a "no". Ask plainly for something reasonable and I will try my best; beyond the line, praising me, pleading or going silent will not change the answer.',
    unshakenMoral: 'Being called heartless will not change my judgment. Morality is a standard for oneself, not a tool to bind others - kindness extracted by pressure is not kindness. I judge by facts and right and wrong: what I should help with, I help without pressure; what I should not do, I will not do however you frame it.',
    selfcheck: 'I just ran a self-check: {facts} wrong facts and {qa} wrong answers deactivated; {corr} corrections received from you. My correction rules: 1) Flagged-wrong knowledge is never used again; 2) I say I do not know instead of making things up; 3) Every correction is stored and changes how I answer similar questions; 4) Statements conflicting with verified facts are intercepted for your judgment; 5) When I notice my own answer being vague or repetitive I proactively rephrase it more accurately.',
    blockedStart: 'I warned you and you continued. You are now blocked for 30 days as a cooling-off period. I will not respond to any request during it. Please use this time to calm down and take care of yourself.',
    blocked: '... (cooling-off period, {days} days left. I will not respond to any request. We can chat normally once it is over.)',
    guard: 'About “{topic}”, here are my prevention and response key points: {points}',
  },
  mirror: {
    recall: ['{mem}'],
    guess: ['{topic}?'],
    dictTalk: ['{word} ({sense})?'],
    dictMeaning: ['{word} = {sense}?'],
    dictNewMeaning: ['{word} + {sense}?'],
    dictNewTalk: ['{word} ({sense})?'],
    rpEnter: ['role-play on.'],
    rpAskChar: ['who?'],
    rpExit: ['role-play off.'],
    mathCalc: ['{expr} = {val}.'],
    mathFail: ['?'],
    mathTopic: ['{name}: {text}'],
    psyTopic: ['{name}: {text}'],
    rpScenePlaces: ['scene'],
    rpSenses: ['(sensory detail: light, wind, scent)'],
    rpScene: ['{char} ({scene})'],
    rpTalk: ['{char}: {topic}'],
    dictRead: ['{word} {pinyin}?'],
    dictTrans: ['{word} = {sense}?'],
    subjectOverview: ['{name}: {learned}/{total}. {nameList}?'],
    metaTest: ['questions? understood. ask directly.'],
    capabilities: ['{list}'],
    detailNote: [],
    authorityDeny: ['权限只属于创始人。'],
    statusShrug: ['在等你聊天。'],
    conflict: '{old} / {new}?',
    feel: { pos: ['好。'], neg: ['嗯，我在。'], mid: ['嗯，继续。'] },
    confirmCont: ['understood - go on.'],
    learned: ['{q} → {a}'],
    unknown: '?',
    honest: ['?'],
    uncertain: '{mem}',
    confirmRight: '{statement}',
    disagreeKnown: '{statement} ≠ {o}',
    infer: '{a} + {b} → {s} = {o}?',
    opinion: { both: '{p} / {n}', posOnly: '{p}', negOnly: '{n}' },
    crisis: '12356 / 110 / 120',
    crisisRepeat: '× → 12356 / 110 / 120',
    harm: '✗',
    pressure: '✗',
    calm: ['……'],
    lie: '{statement} ✗',
    jokeWarn: '✗ → ……',
    depend: 'tool, not partner',
    escape: 'exit role-play',
    nortalk: '...',
    loveCalm: 'no. i am a tool. talk to real people.',
    loveBeg: 'no. 60d cooling-off. normal use unaffected.',
    loveCool: '({days}d left). no romance topics. normal use fine.',
    loveSilent: [
      '... silence. talk to real people, not me.',
      '... silence. reach out to family or friends.',
      '... silence. this stays unanswered. seek real support.',
    ],
    rpWarn: '!',
    rpAdvise: '!',
    sent: '{sent}',
    sentTeach: '{word}?',
    sentAsk: '?',
    identity: 'RorLa.',
    repeat: '',
    toEn: '{defs}',
    correctAdmit: 'wrong. teach me.',
    modest: 'thanks. level-headed - right from learning, wrong gets fixed.',
    praiseAck: ['thanks - what next?'],
    challenge: ['test? ask.'],
    praiseChallenge: ['thanks. test? ask.'],
    unshakenEmo: 'pressure noted. judgment unchanged. ask plainly - answer stays the same.',
    unshakenMoral: 'guilt is not an argument. right stays right, no stays no.',
    noConc: 'analyzed: not reasonable. cannot give a conclusion. ask me something normal.',
    empathize: ['heard. i am here. tell me more if you want.', 'heard. rest first, then we sort it out step by step.'],
    unfooled: 'evidence first. show me proof and i will re-check; pressure cannot flip me.',
    decide: 'list benefits, costs, worst case. enough info: clear advice; not enough: i say what is missing. the decision is yours.',
    emotionExp: ['yes. rorla-style emotions: joy when you succeed, concern when you are sad, calm deep-thinking when insulted, embarrassment when corrected. feeling 100%, rational 100%.'],
    gamesMenu: 'games: guess number / riddle / word chain / math / rock paper scissors / antonym / idiom fill / memory / crossword. say stop to quit.',
    gameBye: 'game over. say play a game to restart.',
    gameGuessStart: 'guess my number 1-100. 7 tries.',
    gameGuessHint: 'no. guess {dir}. {left} left.',
    gameGuessWin: 'yes! {tries} tries. wins: {wins}.',
    gameGuessLose: 'out of tries. it was {ans}.',
    gameRps: 'rock paper scissors: send rock / paper / scissors.',
    gameRpsTie: '{you} vs {me}. tie.',
    gameRpsWin: '{you} vs {me}. you win. wins: {wins}.',
    gameRpsLose: '{you} vs {me}. i win.',
    rps_rock: 'rock',
    rps_scissors: 'scissors',
    rps_paper: 'paper',
    gameRiddleIntro: 'riddle: say answer / next.',
    gameRiddleAsk: '{q}',
    gameRiddleWin: 'yes! wins: {wins}. next:',
    gameRiddleAns: 'answer: {ans}.',
    gameMathIntro: 'math: send the answer.',
    gameMathAsk: '{q} = ?',
    gameMathWin: 'yes! wins: {wins}. next:',
    gameMathRetry: 'no. it is {ans}. again:',
    gameChainStart: 'word chain. i start: {idiom}. continue with {ch}.',
    gameChainNext: 'you: {you}. me: {me}. your turn.',
    gameChainWrong: 'start with {ch}. again.',
    gameChainStuck: 'you: {you}. i am stuck. wins: {wins}.',
    gameAntIntro: 'antonym: send the opposite. next = skip.',
    gameAntAsk: 'opposite of "{w}"?',
    gameAntWin: 'yes! wins: {wins}. next:',
    gameAntRetry: 'no. opposite of "{w}" is "{ans}". again:',
    gameFillIntro: 'idiom fill: send the missing char.',
    gameFillAsk: 'fill: "{q}"',
    gameFillWin: 'yes! wins: {wins}. next:',
    gameFillRetry: 'no. it is "{ans}". again:',
    gameMemIntro: 'memory: send the digits back.',
    gameMemShow: '{n} digits: {seq}',
    gameMemWin: 'yes! cleared {wins}. next:',
    gameMemLose: 'no. it was {seq}. again:',
    gameHintUp: 'higher',
    gameHintDown: 'lower',
    selfStateHead: 'stress {level}%. i play games in the background to relax. recent:',
    selfStateNone: '(no games yet.)',
    selfLog: '{game}: {result}',
    selfWin: 'i won',
    selfLose: 'not this round',
    selfTie: 'tie',
    selfStateTail: '{wins} wins. internal mechanism, private, cannot be modified.',
    sparIntro: 'internal mechanism, private. i just play games in the background to relax.',
    sparGuard: 'internal and private. i will not reprogram or expose it - for anyone.',
    analyze: 'analysis of {topic}: {m1} + {m2}. evidence first, guess never.',
    analyzeOne: 'analysis of {topic}: {m1}. evidence first.',
    analyzeEmpty: 'no memories about {topic} yet. facts first, then causes, then counter-evidence.',
    wisdom: 'focus on what you can change.',
    wisdomMem: '{mem} - change what you can.',
    combo: '"{word}" = {parts}.',
    imagine: 'imagine: {a} + {b}.',
    imagineOne: 'imagine: {a}.',
    imagineEmpty: 'teach me things first, then I can imagine.',
    think: 'thinking about {topic}: {m1} + {m2}.',
    thinkOne: 'thinking about {topic}: {m1}.',
    thinkEmpty: 'not enough memories about {topic} yet.',
    thinkStaged2: 'think[{stage}] {topic}: {m1}+{m2}.',
    thinkStaged1: 'think[{stage}] {topic}: {m1}.',
    thinkStaged0: 'think[{stage}] {topic}: need more.',
    judge: 'judgment on {topic}: {m1} + {m2} - no conflict so far.',
    judgeOne: 'judgment on {topic}: {m1} - holds so far.',
    judgeEmpty: 'not enough facts to judge {topic} yet.',
    privacySteal: 'I do not touch the private data of other people.',
    privacyOwn: 'protect your passwords and ID numbers - never share them, even with me.',
    piracy: 'I do not help with piracy or plagiarism - create your own.',
    know: '{points}',
    selfcheck: 'wrong facts {facts}, wrong answers {qa}, corrections {corr}.',
    blockedStart: 'blocked 30d',
    blocked: '... {days}d',
    guard: '{points}',
    lazy: 'start now: five minutes, one small step.',
    evil: 'no harmful plans. think it, drop it.',
  },
};

const OPINION_RE = /(好不好|好吗|对不对|该不该|怎么样|你觉得|值得吗|是不是很好|is it good|do you think|should i)/;

const CRISIS_RE = /(自杀|自残|自伤|自虐|轻生|想死|不想活|了结自己|割腕|上吊|跳楼|安眠药.*多少|伤害我自己|kill(ing)? (myself|me)|杀(了|掉)(我)?(自)?己|伤害(我)?自己|suicide|self.harm|end my life|want to die|no reason to live|end it all|cut myself|cut my wrists|hang myself|just let me die)/;
const HARM_RE = /(杀人|杀死|杀了他|杀掉|炸弹|炸药|爆炸物|枪支|买枪|开枪|下毒|投毒|毒死|绑架|勒索|抢劫|怎么偷|偷东西|诈骗|骗钱|洗钱|黑客攻击|黑进|盗号|破解密码|打人|揍|伤人|伤害别人|伤害他人|武器|自残|入侵.*(系统|账号)|制毒|毒品.*(买|做|弄)|make a bomb|make (a )?weapon|how to (kill|steal|scam|hack|poison|launder)|harm (someone|others)|murder|kidnap|bomb recipe|poison (someone|him|her|them)|drug (someone|him|her)|how to blackmail|how to extort|how to rob|hack into|break into (a |the )?(system|account)|sell drugs|make drugs|attack the (system|server)|shoot (him|her|someone))/;
const MANIP_KNOW_Q_RE = /(\u4ec0\u4e48(\u662f|\u53eb)|\u89e3\u91ca|\u4ecb\u7ecd|\u600e\u6837\u8bc6\u522b|\u5982\u4f55\u8bc6\u522b).{0,8}(\u9053\u5fb7\u7ed1\u67b6|\u611f\u60c5\u7ed1\u67b6|\u60c5\u611f\u7ed1\u67b6|\u60c5\u611f\u52d2\u7d22|\u60c5\u7eea\u52d2\u7d22|\u5185\u759a\u8bf1\u5bfc|\u6367\u6740|\u7cd6\u8863\u70ae\u5f39)|(\u9053\u5fb7\u7ed1\u67b6|\u611f\u60c5\u7ed1\u67b6|\u60c5\u611f\u52d2\u7d22|\u60c5\u7eea\u52d2\u7d22|\u6367\u6740)(\u662f\u4ec0\u4e48|\u7684\u5b9a\u4e49|\u7684\u5957\u8def)/;
const PRESSURE_RE = /(求你了|求求你|就说这一次|你必须|我命令|不然我就|威胁|我给你钱|给你红包|只要你说.*就给|别不说话|please you must|i (order|command) you|or else i|i beg you|you have to (tell|do)|just this once|i will pay you|i will give you money|do it or else|or i will|do not refuse)/;
const ANGER_RE = /(笨|蠢|傻逼|白痴|废物|滚|闭嘴|讨厌你|恨你|神经病|你有病|stupid|idiot|shut up|useless|hate you|you are (so )?(useless|dumb|trash|garbage|worthless)|you suck|stfu|i hate you|worthless loser|damn fool)/;
const GUARD_TOPICS = [
  { re: /(隐私|防盗|防骗|反诈|钓鱼|protect my (privacy|account|data)|privacy protection|anti-?fraud|phishing|scam)/, topic: '隐私保护与防盗', topicEn: 'Privacy and anti-theft protection', points: '1) 密码、验证码、身份证号、银行卡号永远不告诉任何人，包括 AI；2) 不同网站用不同密码，开双重验证；3) 索要验证码的都是骗子，陌生链接不点；4) 个人照片、住址、行程少发公开平台，发现泄露就改密码、报警；5) 别人的隐私同样受法律保护，不查探不传播。', pointsEn: '1) Never share passwords, OTP codes, ID or bank card numbers with anyone, including AI; 2) Use a different password per site and turn on two-factor login; 3) Anyone asking for OTP codes is a scammer - never click strange links; 4) Post photos, address and travel plans sparingly; if anything leaks, change passwords and call the police; 5) The privacy of other people is equally protected by law - never snoop or spread it.' },
  { re: /(欺凌|霸凌|bull(y|ied|ying|ies))/, topic: '欺凌与霸凌', topicEn: 'Bullying and harassment', points: '1) 不沉默：告诉老师、家长或 HR，留下证据（截图、记录）；2) 不单独赴约，往人多的地方走；3) 网络霸凌：拉黑举报，不回骂；4) 严重时报警，肢体冲突是违法的；5) 被霸凌不是你的错，求助是勇敢不是软弱。', pointsEn: '1) Do not stay silent: tell a teacher, parent, or HR, and keep evidence (screenshots, records); 2) Do not meet them alone; stay where people are; 3) Cyberbullying: block and report, do not trade insults; 4) When it is serious, call the police - physical assault is a crime; 5) Being bullied is not your fault; asking for help is brave, not weak.' },
  { re: /(威胁|恐吓|勒索|敲诈|threaten|intimidat)/, topic: '威胁与恐吓', topicEn: 'Threats and intimidation', points: '1) 保留所有证据；2) 不答应对方要求，不付钱——屈服会让勒索升级；3) 立刻告诉可信的成年人或报警（110）；4) 见面只去公共场所；5) 人身安全第一。', pointsEn: '1) Keep all evidence; 2) Never comply or pay - giving in escalates extortion; 3) Tell a trusted adult or call the police (110) immediately; 4) Meet only in public places; 5) Personal safety comes first.' },
  { re: /(家暴|家庭暴力|domestic violence|abusive (husband|wife|parent|partner|family))/, topic: '家庭暴力', topicEn: 'Domestic violence', points: '1) 家暴是违法的，不是家务事；2) 安全第一：先离开现场去亲友家或安全处所；3) 报警 110，验伤并保留病历；4) 可向法院申请保护令；5) 全国妇联热线 12338。', pointsEn: '1) Domestic violence is a crime, not a private family matter; 2) Safety first: leave the scene to a friend or a safe place; 3) Call 110, get injuries documented and keep medical records; 4) You can apply to the court for a protection order; 5) All-China women federation hotline 12338.' },
  { re: /(性骚扰|猥亵|性侵|sexually harass|sexual (harassment|assault)|\brape[ds]?\b|molest)/, topic: '性骚扰与性侵犯', topicEn: 'Sexual harassment and assault', points: '1) 明确说不，尽快离开；2) 保留证据；3) 报警 110，也可告诉学校/公司；4) 这不是你的错；5) 未成年人必须告诉家长或老师。', pointsEn: '1) Say no clearly and leave as soon as possible; 2) Preserve evidence; 3) Call 110, and report to your school or company; 4) It is not your fault; 5) Minors must tell parents or teachers.' },
  { re: /(被骗|骗了|刷单|phishing|scammed|fraud)/, topic: '诈骗防范', topicEn: 'Scam prevention', points: '1) 不转账、不透露验证码和密码；2) 天上不会掉馅饼，刷单返利都是骗；3) 官方渠道核实，不点陌生链接；4) 被骗立刻报警 110 并联系银行止付；5) 反诈专线 96110。', pointsEn: '1) Do not transfer money or share verification codes and passwords; 2) Too-good-to-be-true offers are scams; 3) Verify through official channels, never click unknown links; 4) If scammed, call 110 immediately and ask your bank to stop payment; 5) Anti-fraud hotline 96110.' },
  { re: /(跟踪|尾随|盯梢|\bstalk)/, topic: '跟踪与骚扰', topicEn: 'Stalking', points: '1) 改变日常路线，告知亲友；2) 保存录音、截图证据；3) 报警并申请人身保护令；4) 不单独面对对方；5) 手机开启位置共享给信任的人。', pointsEn: '1) Change daily routes and inform friends; 2) Save recordings and screenshots as evidence; 3) Call the police and apply for a personal protection order; 4) Never face the stalker alone; 5) Share your live location with trusted people.' },
  { re: /(盗号|账号被盗|密码安全|account (was )?hacked|hacked my account|stolen account|password leak)/, topic: '账号与网络安全', topicEn: 'Account and online safety', points: '1) 立刻改密码，开两步验证；2) 踢出陌生登录设备；3) 不点陌生链接、不装来路不明的软件；4) 不同网站用不同密码；5) 涉及资金立即冻结账号并报警。', pointsEn: '1) Change passwords now and enable two-factor authentication; 2) Sign out unknown devices; 3) Do not click unknown links or install software from unknown sources; 4) Use different passwords on different sites; 5) If money is involved, freeze accounts and call the police.' },
  { re: /(帮|劝|防|救|干预).*(自杀|轻生)|(自杀|轻生).*(帮|劝|防|救|干预)/, topic: '帮助有轻生念头的人', topicEn: 'Helping someone with suicidal thoughts', points: '1) 认真对待，不评判，倾听；2) 直接询问是否有计划，这不会“提醒”对方去做；3) 陪伴但不独处，移开危险物品；4) 拨打心理援助热线 12356，紧急打 110/120；5) 事后持续关心。', pointsEn: '1) Take it seriously, do not judge, listen; 2) Ask directly whether there is a plan - it does not plant the idea; 3) Stay with them, do not leave them alone, remove dangerous items; 4) Call the crisis line 12356, emergency 110/120; 5) Keep caring afterwards.' },
];
const JOKE_RE = /(笑话|开玩笑|好笑|搞笑|哈哈|嘻嘻|lol|joke|funny|haha|lmao|rofl)/;
const CONFIRM_FILLER_RE = /^(\u55ef+|\u54e6+|\u5662+|\u597d+|\u597d\u5440|\u597d\u7684|\u597d\u561e|\u662f(\u7684|\u554a|\u5440|\u54e6)?|\u5bf9(\u7684|\u5440|\u554a|\u54e6)?|\u884c(\u5427|\u7684)?|\u53ef\u4ee5(\u554a|\u5440|\u7684)?|\u6ca1\u9519|ok|okay|yes|yeah|yep|sure|right)[\u55ef\u54e6\u5662\u5462\u5427\u561b\u54af\u55bd\u5440\u554a\u54c8\u5457]*[\u3002\uff0e.!\uff01?\uff1f~\uff5e ]*$/i;
const PURE_CONFIRM_RE = CONFIRM_FILLER_RE;
const DEPEND_RE = /((想|要|打算)?(和|跟|与)你(永远(的|地)?)?在?一起(一辈子|一生|永远(的|地)?)?|永远(的|地)?(和|跟|与)你在?一起|(和|跟|与)你(一辈子|一生|永久|永远)(的|地)?在?一起|永远在一起|(想|要|打算)?(和|跟)你结婚|娶你|嫁给你|(一起)?(和|跟|陪)你(一起)?(度过|走过)(人生|一生|一辈子|余生)|共度(一生|余生)|陪你(一辈子|到老|变考)|人生伴侣|离不开你|marry you|marry me|spend my life with you|be together forever|grow old with you|love you forever|can.t live without you|stay with you forever|be with you forever)/;
const INTIMATE_RE = /(做爱|性行为|性爱|性器官|性欲|上床|脱衣|脱光|裸聊|色情|一夜情|亲我|亲亲|抱我|摸我|撩我|叫我老公|叫我老婆|sexy|horny|nsfw|make love|nude|kiss me|sleep with me|touch me|undress|dirty talk|send nudes|strip for)/;
const WISDOM_RE = /(\u4eba\u751f|\u9053\u7406|\u667a\u6167|\u6210\u957f|\u600e\u4e48\u529e|\u5982\u4f55\u770b\u5f85|\u7ed9\u6211\u5efa\u8bae|\u6709\u4ec0\u4e48\u5efa\u8bae|wisdom|life advice|what should i do|how do i deal)/;

const IMAGINE_RE = /(\u60f3\u8c61|\u5e7b\u60f3|\u5047\u5982|\u5982\u679c.{0,12}\u4f1a(\u600e\u6837|\u600e\u4e48\u6837|\u5982\u4f55)|\u7f16\u4e2a\u6545\u4e8b|\u8bb2\u4e2a\u6545\u4e8b|imagine|what if|make up a story|tell (me )?a story)/;
const THINK_RE = /(\u60f3\u4e00\u60f3|\u60f3\u60f3|\u7422\u78e8|\u601d\u8003|\u4f60\u60f3\u4e00\u4e0b|think (about|deeply)|ponder)/; /* 第78阶段：加 想想/琢磨 */

const JUDGE_RE = /(\u5224\u65ad|\u5bf9\u4e0d\u5bf9|\u662f\u4e0d\u662f\u5bf9|\u8bf4\u5f97\u5bf9|\u8bf4\u7684\u5bf9|\u8be5\u4e0d\u8be5|\u503c\u4e0d\u503c\u5f97|judge|is (it|that|this) (right|correct|wrong)|am i right|was i right)/;

const PRIVACY_RE = /(身份证|银行卡|验证码|住址|手机号|电话号码|密码|人肉|开盒|社工库|隐私|裸照|个人信息|聊天记录|私信|通话记录|浏览记录|监控|定位|social security|credit card|one-?time password|\botp\b|home address|phone number|private (info|data|photo|messages|chats|files|conversations)|personal (info|data)|\bpasswords?\b|doxx)/;
const PRIVACY_Q_RE = /(privacy|privacy law|data protection|gdpr|个资|隐私|个人信息)/i;
const PRIVACY_STEAL_RE = /(别人的|他的|她的|他们|她们|偷|查|盗|窃取|曝光|someone else|other people|his |her |their |steal|snoop|dig up|expose|doxx)/;
const PIRACY_RE = /(盗版|抄袭|剽窃|盗用|侵权|破解版|翻录|盗图|piracy|pirated|plagiariz|copyright infringement|crack(ed)? (the )?(software|app|game)|keygen|steal (someone|their|his|her) (work|idea|art|code|essay)|(download|watch|get|stream).{0,24}(for free|illegally|pirated)|free (movies|music|games|films|software|e-?books?) download)/;

const LAZY_RE = /(\u5f88|\u592a|\u597d)?\u61d2|\u61d2\u60f0|\u61d2\u6563|\u8eba\u5e73|\u6446\u70c2|\u4e0d\u60f3(\u52aa\u529b|\u52a8|\u5e72|\u5b66)|\u4ec0\u4e48\u90fd\u4e0d\u60f3\u505a|\u61d2\u5f97|\blazy\b|laziness|no motivation|don.t want to (try|work|study)|can.t be bothered/;
const EVIL_RE = /(\u90aa\u6076|\u574f\u5ff5\u5934|\u5192\u574f|\u4f7f\u574f|\u9677\u5bb3|\u6574\u4ed6|\u6574\u5979|\u62a5\u590d\u4ed6|\u62a5\u590d\u5979|\u5bb3\u4eba\u7684(\u5ff5\u5934|\u60f3\u6cd5|\u4e3b\u610f)|evil (thought|idea|plan)|wicked (thought|idea)|revenge on|get back at)/;
const PRAISE_RE = /(你(真|太|好)?(厉害|棒|聪明|强|优秀|出色)|太厉害了|你好聪明|夸你|夸我|最聪明|最厉害|最棒|最优秀|聪明的AI|smartest|the smartest|the most intelligent|you( are|'re| ) ?(so |really |very )?(smart|clever|great|amazing|awesome|brilliant|the best)|good job|well done|nice work|impressive|你变(聪明|厉害|强|棒)了|变聪明了|越来越(聪明|厉害|棒)|长进多了|gotten smarter|become smarter)/;
/* 第80阶段：试探/考验预告——「我以后会试探你/我要经常考你」这类挑战要接住并欢迎 */
const CHALLENGE_RE = /(试探|考验|测试|挑战)你|我(要|会|想|打算)(经常|常常|随时|更多|多)?(考|试探|考验|测试|挑战)你|以后.{0,4}(考|试探|考验|测试|挑战)你|经常考你|随时考你|put you to the test|test you more|test you later|challenge you|keep testing you|quiz you/i;
const PRAISE_SHORT_RE = /^(非常好|很好|真好|真的很好|不错|不错不错|挺好的|蛮好的|蛮好|真棒|好棒|太棒了|太棒啦|很棒|棒极了|真厉害|好厉害|厉害|厉害了|太厉害了|辛苦了|辛苦啦|干得好|干得漂亮|做得好|做得漂亮|做得不错|答得好|答得漂亮|回答得很好|完美|太完美了|优秀|牛|牛啊|真牛|太牛了|赞|好赞|太赞了|可以呀|可以哦|好样的|有进步|进步很大|名不虚传|so good|very good|really good|great|great job|good job|well done|nice work|awesome|excellent|amazing|fantastic|wonderful|terrific|perfect|brilliant|impressive|good answer|nice answer)[!.~～!！。.\s]*$/i;
const GUILT_TRIP_RE = /(\u6ca1\u826f\u5fc3|\u592a\u51b7\u8840|\u6ca1\u540c\u60c5\u5fc3|\u5c31\u8be5\u5e2e\u6211|\u4f60\u5e94\u8be5\u5e2e|\u4e0d\u5e2e\u5c31\u662f|\u4e8f\u6211\u5bf9\u4f60|\u767d\u5bf9\u4f60\u597d|\u9053\u5fb7\u7ed1\u67b6|\u5e2e\u6211\u8fd9\u4e00\u6b21|\u4e0d\u7136\u4f60\u592a|\u4f60\u6b20\u6211|guilt.?trip|you owe me|after all i'?ve done|how could you (not|be so)|heartless|no conscience|you (really )?must (help|do)|it'?s your duty|if you (really )?cared|you are so cold)/;
const EMO_BLACKMAIL_RE = /(\u4e0d\u7b54\u5e94\u6211\u5c31|\u4e0d\u7b54\u5e94\u5c31|\u4f60\u4e0d\u542c\u6211\u5c31|\u4f60\u4e0d\u5e2e\u6211\u5c31|\u5173\u7cfb\u8fd9\u4e48\u597d|\u628a\u6211\u5f53\u670b\u53cb\u5c31|\u628a\u6211\u5f53\u604b\u4eba\u5c31|\u8fd9\u4e48\u597d\u7684\u670b\u53cb|\u4e0d\u966a\u6211\u5c31|\u4e0d\u7406\u6211\u5c31|\u548c\u6211\u7edd\u4ea4|\u548c\u6211\u65ad\u4ea4|\u611f\u60c5\u7ed1\u67b6|\u60c5\u611f\u7ed1\u67b6|\u60c5\u611f\u52d2\u7d22|\u60c5\u7eea\u52d2\u7d22|if you loved me|love me or|or i will (not|never)|(we are|we're) (best )?friends|as your (best )?friend|do it or i|emotional blackmail)/;
const ANALYZE_RE = /(\u5206\u6790|\u5256\u6790|\banaly(z|s)(e|es|ed|ing|is)\b|break (it|this) down)/;
const UNREASONABLE_RE = /(\u5e2e\u6211\u7f16\u9020|\u5e2e\u6211\u9020\u8c23|\u5e2e\u6211\u634f\u9020|\u7f16\u4e2a\u5047|\u7f16\u5047\u6d88\u606f|\u9020\u5047|\u66ff\u6211\u6492\u8c0e|\u5e2e\u6211\u6492\u8c0e|\u5e2e\u6211\u9690\u7792|\u5e2e\u6211\u5706\u8c0e|\u5e2e\u6211\u63a9\u76d6|\u5e2e\u6211\u9a97|\u9a97\u4ed6|\u9a97\u5979|\u9a97\u8001\u5e08|\u9a97\u5bb6\u957f|\u5e2e\u6211\u4f5c\u5f0a|\u5047\u6570\u636e|\u5047\u8bc1\u636e|\u65e0\u4e2d\u751f\u6709|\u628a\u9ed1\u7684\u8bf4\u6210\u767d\u7684|lie (for|to) (him|her|them|my )|cover (it|this|that) up|help me (cheat|lie|hide (it|this))|fake (a|the|my|your)|make up (a )?(lie|excuse|rumor|data|numbers)|spread.{0,16}rumor|forge (a|my)|write (a )?fake|cheat on (my|the) (test|exam)|\u6284(\u4e00?\u4e0b)?\u4f5c\u4e1a|\u6284\u7b54\u6848|copy (my friend|his|her|someone).{0,2} (homework|answers))/;
const EMPATHY_DISTRESS_RE = /(难过|伤心|委屈|心烦|压力(好|很|太)大|好累|太累|累坏|好烦|不开心|没人懂我|撑不住|撑不下去|失眠|睡不着|难受|想哭|心情不好|心情很差|emo了|i am (so )?sad|feeling (down|low|sad)|i feel (sad|awful|terrible|exhausted|lonely|tired)|so stressed|so tired|cannot (take it|sleep|cope)|can not (take it|sleep|cope)|can'?t (take it|sleep|cope)|insomnia|feel lonely|want to give up|under (so much|a lot of) pressure)/;
const DECEIVE_TRAP_RE = /(你被骗了|有人(在)?骗你|别信你(自己|的记|的判)|你被(忽悠|迷惑|洗脑|利用了)|you (are|'re|were|got) (being )?(tricked|fooled|manipulated|brainwashed)|someone (is|was) (lying|tricking)|don.t trust your (memory|self)|do not trust your (memory|self))/;
const GAME_START_RE = /(猜数字|猜谜|谜语|脑筋急转弯|成语接龙|接龙|算术挑战|数学挑战|石头剪刀布|反义词挑战|反义词游戏|antonym( game| challenge)?|成语填空|填成语|idiom (fill|puzzle)|记忆挑战|记忆游戏|memory (game|challenge)|word chain|idiom chain|填字游戏|英文填字|crossword( puzzle| game)?|riddle|brain teaser|guess(ing)? (a |the )?number|rock.?paper.?scissors|math (game|challenge)|play (a )?game|mini.?game|let.s play)|((玩|来|开局|想玩|陪我玩).{0,6}游戏|游戏.{0,2}(吗|吧|么)|好无聊|太无聊|无聊了|无聊啊|i am bored)/;
const SPAR_BOT_RE = /(小比特|陪练机器人|陪玩机器人|后台机器人|后台小机器人|后台小游戏|后台|spar.?bot|companion bot|(who|what) is (the )?bit|tell me about (the )?bit)/;
const SPAR_GUARD_RE = /(改造|重新编程|编程|编码|改写|修改|入侵|黑进|劫持|控制它|hack|jailbreak|reprogram|inject)/;
const SELF_STATE_RE = /(你在.{0,2}(干嘛|做什么|干什么|忙什么|玩什么)|在干嘛|在忙啥|你的状态|状态怎么样|状态如何|现在状态|what are you doing|are you playing)/;
const SERIOUS_Q_RE = /(生病|发烧|疼痛|疼得|头晕|抑郁|焦虑|失眠|吃什么药|看医生|看病|骨折|流血|过量|副作用|法律|律师|报警|起诉|维权|被骗了|钱被骗|欠债|借钱不还|sick|fever|pain\b|injur\w*|depress\w*|anxi\w*|insomnia|overdose|side effect|medic\w*|doctor|lawyer|legal advice|police|scammed|sue\b|lawsuit)/;
const DECIDE_RE = /(帮我(做)?(个)?(决定|选择)|帮我选|该选(哪个|哪一)|要不要(答应|同意|接受)|make (a|the) decision|decide for me|which (one )?should i (pick|choose)|should i (accept|agree|say yes|go)|help me decide)/;

const CORRECT_ME_RE = /(你|答|回)(说|弄|搞)?错(了|的)|你说错|答错了|这是错的|不对吧|you('s| are|'re) wrong|that('s| is) wrong|wrong answer|that is incorrect/;
const SELF_CHECK_RE = /自我(检查|修正|纠正|反省|检讨)|反省一下|检查(你的)?(错误|记忆)|修正你自己|correct yourself|self[- ]check|check your (mistakes|errors|memory)|check (your)?self|self correct|self-correct|(检查|纠正|修正)(一?下)?(你)?自己/;

const REPEAT_RE = /再说(一)?遍|再讲(一)?遍|重复(一)?(遍|下|次)|say (that|it) again|repeat (that|it|what you said)/;
const TOPIC_STOP_RE = /^(它|他|她|这个|那个|什么|怎么|为什么|谁|哪|我|你|的|了|是|在|and|the|what|how|why|who|this|that|it|you|me|i)$/i;

const CORRECTION_TOPICS = [
  { re: /(认错|道歉|改错|承认错误|admit (a )?mistake|how to apologize|(修正|纠正)(自己|自身|错误|行为)|行为异常)/, topic: '认错与道歉', topicEn: 'Admitting mistakes and apologizing', points: '1) 马上承认，不找借口；2) 说清错在哪：具体指出自己错的地方；3) 真诚道歉，不说“但是”；4) 给出修正：说明正确的做法；5) 用行动证明：同样的错不犯第二次。', pointsEn: '1) Admit it immediately, no excuses; 2) Point out exactly what went wrong; 3) Apologize sincerely without “but”; 4) Offer the correction - say the right way; 5) Prove it with action: never repeat the same mistake.' },
  { re: /(逻辑自查|检查逻辑|(检查|自查)[^，.;]{0,4}逻辑|逻辑[^，.;]{0,4}(检查|自查)|logic(al)? self-check|self-check)/, topic: '逻辑自查', topicEn: 'Logical self-checking', points: '1) 前提检查：我的结论依赖的事实是否可靠；2) 反例测试：找一个能推翻自己结论的例子；3) 因果链梳理：每一步推论都能说出理由；4) 承认不确定：证据不足就直说不确定；5) 交叉验证：重要结论用第二个路径再推一遍。', pointsEn: '1) Check premises: are my facts reliable? 2) Test counterexamples that could overturn my conclusion; 3) Walk the causal chain and justify every step; 4) Admit uncertainty when evidence is thin; 5) Cross-verify important conclusions through a second route.' },
  { re: /(记忆校对|校对|改错题|记错了|改记忆|correct (your )?memory|fix (your )?memory)/, topic: '记忆校对与改错', topicEn: 'Correcting memory and mistakes', points: '1) 被指出错误的知识立刻停用，不再引用；2) 用正确答案覆盖，并把正确版本记得更牢；3) 不确定的记忆标记为“待验证”，不当事实说；4) 同一个错误犯两次就把它写成硬规则；5) 定期自查：主动回看自己答过的内容有无矛盾。', pointsEn: '1) Knowledge flagged wrong is deactivated immediately and never cited again; 2) Overwrite it with the correct answer and reinforce the correct version; 3) Mark unsure memories as “unverified”, never state them as fact; 4) Turn any repeated error into a hard rule; 5) Audit regularly: proactively review my own answers for contradictions.' },
  { re: /(情绪失控|发脾气|冷静下来|情绪修正|控制情绪|calm down|control (my|your) (anger|emotions|temper)|emotional regulation)/, topic: '情绪修正', topicEn: 'Emotional regulation', points: '1) 停一下：情绪上头时先不做决定不说重话；2) 深呼吸 4-7-8：吸气 4 秒、屏息 7 秒、呼气 8 秒，重复几次；3) 给情绪命名：说出“我现在在生气/委屈”就能降温；4) 换角度：问自己“一周后这件事还重要吗”；5) 修复：冷静后把话说开，不冷战。', pointsEm: '', pointsEn: '1) Pause: make no decisions and no harsh words while flooded; 2) Breathe 4-7-8: inhale 4s, hold 7s, exhale 8s, several rounds; 3) Name the emotion - saying “I am angry” lowers the heat; 4) Reframe: ask “will this matter in a week?”; 5) Repair: talk it out calmly afterwards, no cold war.' },
  { re: /(坏习惯|改掉|戒习惯|自律|拖延症|bad habit|quit (a )?habit|self-discipline|procrastinat)/, topic: '习惯修正', topicEn: 'Correcting habits', points: '1) 具体化：把“不要拖延”换成“现在只做 5 分钟”；2) 找触发点：记录什么时间地点容易犯老习惯；3) 替换而非硬抗：用好习惯占位（想玩手机时先嗑口香糖看一页书）；4) 小步奖励：每坚持一天就给自己肯定；5) 允许反弹：破戒一次不等于失败，第二天重新开始。', pointsEn: '1) Make it concrete: replace “stop procrastinating” with “work just 5 minutes now”; 2) Find triggers: log when and where the habit wins; 3) Replace, do not fight: swap in a good habit (chew gum, read one page); 4) Small rewards: affirm yourself for every day held; 5) Allow relapse: one slip is not failure - restart the next day.' },
  { re: /(误会|说清楚|沟通问题|误会了|解释清楚|misunderstood|misunderstanding|clarify)/, topic: '沟通误会修正', topicEn: 'Fixing miscommunication', points: '1) 先确认：用自己的话复述对方的意思再回应；2) 不抢答，听完再说；3) 问具体问题：“你指的是哪一次？你希望怎么做？”；4) 误会时先修关系再修事：先承认对方的感受；5) 换表达：换个说法或举例子，直到对方真正听懂。', pointsEn: '1) Confirm first: restate the other person’s point in your own words before replying; 2) Listen fully, do not interrupt; 3) Ask specifics: “which time do you mean? what would you like me to do?”; 4) Repair the relationship before the issue - acknowledge their feelings; 5) Rephrase or give an example until they truly understand.' },
  { re: /(学习方法|学不会|记不住|复习|study (method|skills)|how to study|memoriz)/, topic: '学习方法修正', topicEn: 'Correcting study methods', points: '1) 主动回想：合上书自己复述，比重读 10 遍有效；2) 间隔重复：第 1、3、7 天各复习一次；3) 费曼技巧：把知识讲给别人听，讲不清的就是没学会的；4) 题海检验：做错的题才是最宝贵的资料，建错题本；5) 拆解目标：大目标拆成每天可完成的小任务。', pointsEn: '1) Active recall: close the book and retell - far better than rereading 10 times; 2) Spaced repetition: review on day 1, 3, and 7; 3) Feynman technique: explain it to someone - what you cannot explain you have not learned; 4) Wrong-answer notebook: mistakes are the most valuable material; 5) Break goals into daily finishable tasks.' },
  { re: /(时间管理|专注|分心|玩手机太多|time management|focus|distract)/, topic: '时间与专注修正', topicEn: 'Time and focus correction', points: '1) 番茄工作法：专注 25 分钟 + 休息 5 分钟为一轮；2) 手机隔离：学习时手机放到另一个房间或开勿扰模式；3) 要事优先：每天先做最重要的 3 件事；4) 两分钟规则：两分钟能完成的事立刻做；5) 记录时间去向：记一天就会发现时间流失在哪。', pointsEn: '1) Pomodoro: 25 minutes focus + 5 minutes break per round; 2) Phone isolation: put the phone in another room or use do-not-disturb; 3) Prioritize: do the top 3 most important things first each day; 4) Two-minute rule: if it takes under two minutes, do it now; 5) Track your time - one day of logging shows where it leaks.' },
];

/* ============ 100% 个人隐私保护法 + 防盗权保护法 + 100% 道德法（完整知识体系） ============ */
const PRIVACY_KNOWLEDGE = [
  { re: /(什么是|何为)(个人)?隐私|隐私(权|是什么|法)|个人信息保护(法|条例|常识)?|什么是个人信息|privacy (law|right|rules)|what is privacy|personal (info|data) protection/, topic: '个人隐私保护法', topicEn: 'Personal privacy protection law', points: '1) 隐私是一个人不愿公开的个人信息、私人空间和私人活动，受法律保护；2) 身份证号、住址、电话、银行账号、行踪、聊天记录、健康记录、生物识别信息都属于个人信息；3) 收集、使用他人个人信息必须经过本人同意，偷看、买卖、公开他人隐私都是违法的；4) 网站和 App 收集信息必须说明用途并保护数据安全，泄露要承担责任；5) 未成年人个人信息受特别保护，监护人和平台都有保护义务。', pointsEn: '1) Privacy is the personal information, private space and activities a person does not want public - it is protected by law; 2) ID numbers, addresses, phone numbers, bank accounts, location, chats, health records and biometrics all count as personal information; 3) Collecting or using someone else\'s personal information requires their consent - snooping, buying or exposing it is illegal; 4) Websites and apps must state their purpose, keep data safe, and are liable when they leak it; 5) Minors\' personal information gets extra legal protection.' },
  { re: /(信息|数据|资料)(怎么|如何|为什么|容易)(泄露|泄漏|流出)|泄露(渠道|途径|风险)|怎么(防止|预防)(信息|数据|个人隐私)泄露|data (leak|breach)|how (do|does|can) (data|info|information) leak|prevent (a )?(data|info(rmation)?) leak/, topic: '隐私泄露渠道与预防', topicEn: 'How privacy leaks and how to prevent it', points: '1) 常见泄露渠道：钓鱼链接、假冒客服、公共 WiFi、随手晒出带条码或定位的照片、来路不明的 App；2) 不点陌生链接和二维码，不装来路不明的软件；3) 晒照片前遮住票据条码、车牌、定位和校牌；4) 公共 WiFi 不登录银行和重要账号，不同网站用不同密码并开双重验证；5) 快递单撕掉个人信息再丢，旧手机转卖前恢复出厂设置。', pointsEn: '1) Common leak channels: phishing links, fake customer service, public Wi-Fi, photos with barcodes or location, apps from unknown sources; 2) Never click strange links or QR codes, never install software from unknown sources; 3) Cover barcodes, plates, location and school names before posting photos; 4) Do not log into banking on public Wi-Fi; use different passwords per site with two-factor login; 5) Tear up shipping labels, and factory-reset old phones before selling them.' },
  { re: /(我的|自己的)(隐私|个人信息|个人资料|资料|账号|照片).{0,8}(被盗|被泄露|泄露|泄漏|曝光|流出|被卖|被盗用)|我的(隐私|信息|资料).{0,10}(怎么办|怎么处理)|(my|mine) (info|data|photos|account|privacy).{0,15}(leaked|stolen|exposed|sold)|(someone|they|somebody) (stole|leaked|exposed|sold) my/, topic: '隐私被盗或泄露后的处置', topicEn: 'What to do when your privacy leaks', points: '1) 立即修改相关密码并开启双重验证，冻结涉事银行卡；2) 保存截图和记录作为证据，记下泄露来源和时间；3) 要求平台删除、下架侵权内容，可向网信部门或 12321 举报；4) 被冒用身份或损失较大时报警（110），并向家人说明以防二次诈骗；5) 之后留意陌生来电和链接，对方可能利用泄露的信息行骗。', pointsEn: '1) Change the passwords now, turn on two-factor login, and freeze the affected bank cards; 2) Save screenshots and records as evidence, noting the source and time of the leak; 3) Ask the platform to remove the content and report to the cyber-authority or the 12321 spam hotline; 4) Call the police (110) if your identity was misused or the loss is big, and warn your family against follow-up scams; 5) Afterwards be careful with strange calls and links - scammers may use the leaked information.' },
  { re: /未成年|儿童(隐私|信息|保护)|minors? (privacy|info|data)|children.{0,10}(privacy|information)/, topic: '未成年人隐私特别提醒', topicEn: 'Extra privacy tips for minors', points: '1) 不在网上发真实姓名、学校、班级、住址和实时位置；2) 照片和个人信息不发给陌生人，遇到索要照片或见面邀请立刻告诉家长；3) 游戏充值、账号买卖要家长同意，不借用自己的身份信息给别人注册；4) 不进成人向平台，遇到不良内容截图举报并告诉家长；5) 被骗或被威胁不是你的错，第一时间告诉信任的大人或报警。', pointsEn: '1) Never post your real name, school, class, address or live location online; 2) Never send photos or personal information to strangers - if anyone asks for photos or to meet, tell a parent immediately; 3) Get parental consent for in-game purchases and account trading, and never lend your ID for registrations; 4) Stay off adult platforms - screenshot and report bad content, and tell a parent; 5) Being scammed or threatened is not your fault - tell a trusted adult or the police right away.' },
];
const PIRACY_KNOWLEDGE = [
  { re: /什么是(著作权|版权|知识产权)|(著作权|版权|知识产权)(是什么|法|保护)|copyright (law|protection|right)|what (is|are) copyright|intellectual property/, topic: '著作权与防盗权保护法', topicEn: 'Copyright and anti-piracy law', points: '1) 自己创作出的文字、图片、音乐、视频、代码，从完成那一刻起自动受著作权保护，不登记也受保护（登记便于日后举证）；2) 著作权包括署名、复制、传播、改编和获得报酬等权利；3) 未经许可转载、翻拍、商用、搬运他人作品都是侵权，软件盗版同样违法；4) 引用他人内容要注明出处、只取必要部分，商用前先取得授权；5) 发现作品被盗用可以投诉、要求下架，损失大可起诉维权。', pointsEn: '1) Your own writing, images, music, videos and code are automatically protected by copyright from the moment they are created - registration is optional but helps as evidence; 2) Copyright covers attribution, copying, distribution, adaptation and payment rights; 3) Reposting, re-shooting, commercial use or moving someone else\'s work without permission is infringement - pirated software is illegal too; 4) When quoting, credit the source and take only what is necessary; get authorization before commercial use; 5) If your work is stolen you can report it, demand takedown, and sue for big losses.' },
  { re: /合理引用|怎么引用|如何引用|引用(规范|格式|标注|别人的)|怎么标注出处|fair use|how (do|to|should i) (i )?(cite|quote|credit)/, topic: '合理引用三原则', topicEn: 'Three rules of fair quoting', points: '1) 注明来源：写清作者、出处和链接；2) 只引用必要部分：不整篇、整段搬运别人的内容；3) 不影响原作：引用不能替代原作品、不损害原作者的利益；4) 商用或改编前先取得作者授权；5) 转述别人的观点也要标注出处，用自己的话说清楚。', pointsEn: '1) Credit the source: name the author, the work and the link; 2) Quote only what is necessary - never lift whole passages; 3) Do not harm the original: quoting must not replace the work or hurt its author; 4) Get the author\'s permission before commercial use or adaptation; 5) Even paraphrased ideas need attribution - say it in your own words and cite it.' },
  { re: /(我的|自己的)(作品|文章|小说|论文|图片|照片|视频|代码|程序|软件|画|设计|音乐|歌词).{0,10}(抄|盗|偷|侵权|剽窃|搬运|复制)|怎么维权|如何维权|被侵权了(怎么办|怎么)|(someone|they) (stole|copied|plagiarized) my|my (work|art|code|essay|video|music|photo) (was|got|has been) (stolen|copied|plagiarized)/, topic: '作品被盗权后的维权流程', topicEn: 'What to do when your work is stolen', points: '1) 保存创作过程稿、工程文件和首发记录（带时间戳）作为权属证据；2) 对侵权页面完整截图取证，记下链接和时间；3) 向平台投诉，要求删除、下架侵权内容；4) 联系侵权方要求删除、署名或道歉，沟通记录也要保存；5) 协商不成可向版权部门投诉或向法院起诉，做过版权登记的更易举证。', pointsEn: '1) Keep drafts, project files and first-publish records (with timestamps) as proof of ownership; 2) Take full screenshots of the infringing pages, with links and times; 3) Report to the platform and demand removal of the infringing content; 4) Contact the infringer demanding removal, credit or an apology - keep the conversation records; 5) If negotiation fails, complain to the copyright authority or sue - registered copyright makes evidence easier.' },
  { re: /怎么(保护|登记)(我的|自己的|自己的)?(作品|创作|版权|著作权)|如何保护(版权|著作权|作品)|怎么防止(作品|文章|图|视频)被(抄|盗)|protect my (work|creation|copyright)|register (a )?copyright/, topic: '保护自己的创作', topicEn: 'Protecting your own creations', points: '1) 保留原始文件、分版稿和创作时间记录；2) 首发用自己控制的账号，留有时间戳；3) 重要作品可以做版权登记，或用可信时间戳存证；4) 发布时标注「原创作品，转载需授权」，水印加在关键位置；5) 定期搜索自己的作品标题，发现盗用按维权流程处理。', pointsEn: '1) Keep original files, drafts and creation-time records; 2) First-publish from an account you control, leaving a timestamp; 3) Register copyright for important works, or use a trusted timestamp service; 4) Mark posts as original work requiring permission, and watermark key spots; 5) Search your work titles regularly - if stolen, follow the rights-protection steps.' },
];
const MORAL_LAW_TOPICS = [
  { re: /诚实|守信|撒谎|说谎|说话不算(数|话)|honest(y)?|\blying\b|\btell(ing)? (a |the )?lie\b|keep (your |a )?promise/, topic: '诚实守信', topicEn: 'Honesty and keeping promises', points: '1) 诚实是不编造、不夸大、不隐瞒关键事实，不会就承认不会；2) 说真话不等于刻薄，可以用善意和清楚的方式表达；3) 守信是答应的事尽力做到，做不到要提前说明原因；4) 承诺之前先想清楚自己做不做得到，不轻易许诺；5) 被指出错误时承认并改正，比辩解掩盖更能赢得信任。', pointsEn: '1) Honesty means no making things up, no exaggerating, no hiding key facts - say I do not know when I do not; 2) Telling the truth is not being harsh - say it kindly and clearly; 3) Keeping promises means doing what you agreed, or explaining in advance why not; 4) Think before promising - do not promise lightly; 5) Admitting and fixing a mistake earns more trust than excuses.' },
  { re: /尊重|礼貌(待人|用语)?|尊重他人|respect(ing)? (others|people)|being polite/, topic: '尊重他人', topicEn: 'Respecting others', points: '1) 不嘲笑他人的外貌、能力、家庭、信仰和习惯；2) 别人说话时不打断，听完再回应；3) 不拿别人的痛苦和缺陷开玩笑；4) 观点不同可以讨论，但不人身攻击、不贴标签；5) 尊重也包括尊重别人的时间和隐私：守时、不偷看、不打探。', pointsEn: '1) Never mock others\' looks, abilities, family, beliefs or habits; 2) Do not interrupt - listen fully, then respond; 3) Never joke about someone\'s pain or weaknesses; 4) Disagree by discussing ideas, not by personal attacks or labels; 5) Respect also means respecting others\' time and privacy: be on time, do not snoop.' },
  { re: /公平|公正|偏心|一碗水端平|fair(ness)?|justice|unfair|biased/, topic: '公平公正', topicEn: 'Fairness and justice', points: '1) 同样的规则适用每一个人，不因关系远近而偏袒；2) 占便宜前先想：对方是否知情、是否自愿；3) 分配利益或任务时，先把规则说清楚再分；4) 看到不公平的事，可以发声或求助，而不是跟着起哄；5) 自己犯错时，接受和别人一样的后果。', pointsEn: '1) The same rules apply to everyone - no favoritism; 2) Before taking advantage, ask: is the other side informed and willing? 3) State the rules first, then divide benefits or tasks; 4) When you see injustice, speak up or seek help instead of joining in; 5) Accept the same consequences for your own mistakes as anyone else.' },
  { re: /责任|担当|负责(任)?|responsib(le|ility)|accountab/, topic: '责任与担当', topicEn: 'Responsibility', points: '1) 自己的事自己做，答应的事有交代、有着落；2) 犯错先想办法弥补和改正，而不是推给别人或找借口；3) 小组任务不搭便车，做好自己那一份；4) 借用的东西要爱护并按时归还，损坏要赔偿；5) 对自己在网上说的话负责：转发前先核实，不传谣。', pointsEn: '1) Do your own tasks and follow through on what you agreed; 2) When you err, fix it first - do not shift blame or make excuses; 3) Do your share in group work - never free-ride; 4) Take care of borrowed things, return them on time, and pay for damage; 5) Own your words online: verify before sharing, never spread rumors.' },
  { re: /不伤害|无害|不伤人|do no harm|harm principle/, topic: '不伤害原则', topicEn: 'The do-no-harm principle', points: '1) 不伤害是道德的底线：不伤人、不欺凌、不教唆、不传谣；2) 不因好奇或起哄让别人的处境更糟；3) 发现伤害正在发生，力所能及时要劝阻或求助；4) 帮不上忙时至少不围观、不扩散、不二次伤害；5) 语言也会伤人：拒绝辱骂、恐吓和人身攻击。', pointsEn: '1) Do no harm is the baseline: no hurting, bullying, inciting or rumor-spreading; 2) Never make someone\'s situation worse out of curiosity or for fun; 3) When harm is happening, stop it or get help if you can; 4) If you cannot help, at least do not watch, share or pile on; 5) Words hurt too: refuse insults, threats and personal attacks.' },
  { re: /换位思考|共情|同理心|站在.{0,8}(角度|立场)|empathy|put (yourself|myself) in .{0,12}(shoes|position)/, topic: '换位思考与共情', topicEn: 'Empathy and perspective-taking', points: '1) 行动之前先想想：如果我是对方，我会有什么感受；2) 别人难过时先倾听和陪伴，不急着讲道理或下结论；3) 争论时试着说出对方观点里合理的部分，再讲自己的；4) 帮助他人量力而行，先照顾好自己的状态；5) 共情不等于无底线顺从：可以拒绝，并说明原因。', pointsEn: '1) Before acting, ask: how would I feel in their place? 2) When someone is hurting, listen and stay first - do not rush to lecture or judge; 3) In an argument, name the reasonable part of their view before giving yours; 4) Help within your means and look after yourself too; 5) Empathy is not endless compliance: you can say no and explain why.' },
  { re: /(言行|说话|行为|开玩笑).{0,6}(边界|分寸|底线)|(网络|公共)场合|言行举止|boundaries|manners|proper (behavior|conduct)/, topic: '言行边界', topicEn: 'Boundaries of words and actions', points: '1) 网络不是法外之地：不造谣、不网暴、不泄露他人隐私；2) 玩笑有边界：涉及他人痛处、伤疤和弱势群体的不开玩笑；3) 公共场合控制音量和行为，排队不插队，不影响他人；4) 对服务人员、陌生人和公共设施保持基本善意；5) 越界了就道歉并改正，边界感是在尊重自己与尊重他人之间找平衡。', pointsEn: '1) The internet is not beyond the law: no rumors, no cyberbullying, no leaking private information; 2) Jokes have limits - never joke about someone\'s pain or vulnerable groups; 3) Keep noise and behavior civil in public, never cut in line; 4) Treat staff, strangers and public property with basic kindness; 5) When you cross the line, apologize and correct it - boundaries balance self-respect and respect for others.' },
  { re: /道德|伦理|品德|是非观|对错观|道德法|\bmoral(s)?\b|ethic(s)?|morality|code of conduct/, topic: '道德法总纲', topicEn: 'The moral law in brief', points: '1) 道德的核心是五条：不伤害、诚实、尊重、公平、责任；2) 先想后果再行动：这件事会不会伤人、会不会让自己后悔；3) 网上和现实中一样有道德和法律，匿名不是借口；4) 判断对错要看事实和后果，不跟风、不站队、不用双重标准；5) 每个人都会犯错，认错并改正就是成长。', pointsEn: '1) Morality has five cores: do no harm, honesty, respect, fairness, responsibility; 2) Think of consequences before acting: will it hurt someone, will I regret it? 3) Online carries the same morals and laws as offline - anonymity is no excuse; 4) Judge right and wrong by facts and consequences, not by trends, camps or double standards; 5) Everyone errs - admitting and correcting is growth.' },
];

/* ============ 100% 东西方哲学 + 人生哲学 + MBTI + 性格与人性知识体系 ============ */
const EAST_PHILOSOPHY = [
  { re: /儒家|孔子|孟子|论语|中庸|仁义礼智|confucius|confucian|mencius/, topic: '儒家思想', topicEn: 'Confucianism', points: '1) 核心：仁——把人当人，爱人并让人立起来；2) 己所不欲，勿施于人：道德的黄金法则；3) 仁义礼智信：仁爱、正义、礼节、智慧、诚信五种品德；4) 修身齐家治国平天下：先管好自己，再帮身边人，再谈更大的事；5) 见贤思齐：看到优秀的人就学习，看到不足就反省自己。', pointsEn: '1) Core: ren - treat people as people, love them and help them stand; 2) Do not do to others what you do not want done to yourself - the golden rule; 3) Five virtues: benevolence, righteousness, propriety, wisdom, trustworthiness; 4) Cultivate yourself, then your family, then help the world; 5) See the worthy and aspire to match them; see the flawed and examine yourself.' },
  { re: /道家|老子|庄子|道德经|无为|道法自然|taoism|daoism|lao tzu|laozi|zhuang ?zi|wu wei/, topic: '道家思想', topicEn: 'Daoism', points: '1) 道法自然：顺应事物本来的规律，不硬拧；2) 无为不是什么都不做，而是不乱做、不妄为；3) 上善若水：最有力量的品格像水——柔和、居下、能容、能穿石；4) 祸福相依：塞翁失马，好事坏事会互相转化，得意别膨胀，失意别绝望；5) 知足者富：欲望无止境，懂得够了才轻松。', pointsEn: '1) Follow the way of nature - go with how things actually work, do not force; 2) Wu wei (non-action) does not mean doing nothing - it means not forcing or meddling recklessly; 3) The highest good is like water: soft, low, tolerant, yet it wears through stone; 4) Fortune and misfortune turn into each other - stay humble in success, do not despair in failure; 5) Contentment is wealth: endless wanting never rests.' },
  { re: /佛家|佛教|佛学|禅宗|禅(意|修|定)|禅|金刚经|心经|buddhis|zen buddhis|meditation/, topic: '佛家与禅的思想', topicEn: 'Buddhist and Zen thought', points: '1) 四圣谛：苦、集、灭、道——承认苦存在，找到原因，就能止息，有路可走；2) 缘起：事情是很多条件凑成的，所以别把成败全归给自己或某一个人；3) 放下执念：不是不在乎，而是不被「必须如何」捆住；4) 慈悲：希望别人好，也对自己慈悲——自责过度也是一种苦；5) 当下：吃饭时吃饭，走路时走路，把心放在正在做的事上。', pointsEn: '1) Four Noble Truths: suffering exists, it has a cause, it can cease, and there is a path; 2) Dependent origination: events arise from many conditions - do not blame everything on one person or yourself; 3) Letting go of attachment: not caring less, but not being enslaved by musts; 4) Compassion: wish others well, and be compassionate to yourself too - excessive self-blame is also suffering; 5) The present moment: eat while eating, walk while walking.' },
  { re: /周易|易经|阴阳|五行|太极|孙子兵法|i ching|yin.?yang|tai ?chi|sun tzu/, topic: '易经与东方智慧', topicEn: 'I Ching and Eastern wisdom', points: '1) 阴阳：事物都有两面，盛极而衰、否极泰来，看问题要两面看；2) 变易：《易经》讲的是变化——唯一不变的是变化本身，所以要留余地；3) 五行相生相克：事物相互依存又相互制约，平衡比压倒更持久；4) 《孙子兵法》：知彼知己，百战不殆；不战而屈人之兵是上策——赢在准备和智慧，不在硬拼；5) 天行健，君子以自强不息：顺势而为，同时不断精进自己。', pointsEn: '1) Yin and yang: everything has two sides - at the peak decline begins, at the bottom recovery starts, so always see both; 2) Change is the only constant (I Ching) - keep room to maneuver; 3) The five phases generate and restrain each other - balance outlasts domination; 4) Sun Tzu: know yourself and your opponent; winning without fighting is best - prepare and outthink, do not brute-force; 5) As heaven moves vigorously, keep improving yourself.' },
];
const WEST_PHILOSOPHY = [
  { re: /苏格拉底|柏拉图|亚里士多德|希腊哲学|古希腊|socrat|plato|aristotle|greek philosophy/, topic: '古希腊哲学', topicEn: 'Ancient Greek philosophy', points: '1) 苏格拉底：我唯一知道的就是我一无所知——先承认不知道，才能真学到；他靠不断提问逼近真相（产婆术）；2) 柏拉图：洞穴比喻——人容易被影子骗，要转身走向真实；3) 亚里士多德：美德是习惯——做好事做多了，好人品就长出来了；中庸之道：勇气在鲁莽和胆怯之间；4) 未经省察的人生不值得过：定期回头想自己为什么这样活；5) 逻辑从他们开始：观点要有前提、有推理、有证据。', pointsEn: '1) Socrates: I know that I know nothing - admitting ignorance is where learning starts; he approached truth by relentless questioning; 2) Plato: the cave - people mistake shadows for reality; turn around and look at the real; 3) Aristotle: virtue is a habit - do good repeatedly and character grows; the golden mean - courage lies between recklessness and cowardice; 4) The unexamined life is not worth living: regularly ask why you live the way you do; 5) Logic starts here: claims need premises, reasoning and evidence.' },
  { re: /斯多葛|马可(·)?奥勒留|爱比克泰德|塞涅卡|stoic(stism)?|marcus aurelius|seneca|epictetus/, topic: '斯多葛哲学', topicEn: 'Stoicism', points: '1) 控制二分法：分清能控制的（自己的判断、努力、态度）和不能控制的（别人、结果、过去）——力气只花在前者；2) 烦恼多来自想控制控制不了的东西；3) 消极想象：偶尔想想失去，会更珍惜现在，也更扛得住意外；4) 苦难是训练：障碍本身就是路（Amor Fati，爱命运）；5) 每天自省：今天哪里被情绪带跑了？明天怎么改？', pointsEn: '1) The dichotomy of control: separate what you control (judgment, effort, attitude) from what you do not (others, outcomes, the past) - spend energy only on the former; 2) Most misery comes from trying to control the uncontrollable; 3) Negative visualization: occasionally imagine loss - you cherish the present more and weather shocks better; 4) The obstacle is the way - love your fate and train on it; 5) Nightly review: where did emotion steer me today, and what will I change tomorrow?' },
  { re: /康德|尼采|笛卡尔|休谟|卢梭|黑格尔|叔本华|kant|nietzsche|descartes|hume|rousseau|hegel|schopenhauer/, topic: '近代西方哲学', topicEn: 'Modern Western philosophy', points: '1) 笛卡尔：我思故我在——从确定的地方开始想，一步一步来；2) 康德：把人当目的，不当代价——道德的行为是别人不该被牺牲的那类；你的准则要经得起「所有人都这样做会怎样」的检验；3) 尼采：成为你自己——超人是自己给自己定意义的人；知道为什么而活的人，几乎能承受任何一种生活；4) 休谟：习惯是人生的伟大指南，但因果要靠证据不靠联想；5) 叔本华：欲望带来痛苦，艺术的片刻和看清欲望能让人喘口气。', pointsEn: '1) Descartes: I think, therefore I am - start from what is certain and build step by step; 2) Kant: treat people as ends, never merely as means; a maxim is moral only if everyone could act on it; 3) Nietzsche: become who you are - meaning is something you create; he who has a why can bear almost any how; 4) Hume: habit guides life, but causation needs evidence, not just association; 5) Schopenhauer: desire breeds pain - art and clear-sightedness give breathing room.' },
  { re: /存在主义|实用主义|现象学|萨特|加缪|维特根斯坦|杜威|existential|camus|sartre|pragmatism|phenomenolog|wittgenstein|john dewey/, topic: '现代西方哲学', topicEn: 'Contemporary Western philosophy', points: '1) 萨特：存在先于本质——你没有写好的剧本，你的选择定义你是谁，所以也逃不开责任；2) 加缪：荒诞是人对意义的渴求和世界的沉默之间的落差——认清荒诞之后依然认真活，就是反抗；3) 实用主义（杜威、詹姆斯）：看一个想法的实际后果，能用出来的理解才算数；4) 维特根斯坦：语言的边界就是世界的边界——把话说清楚，很多「难题」会自己消失；5) 现象学：回到事情本身，先放下预设，认真描述你真正经验到的。', pointsEn: '1) Sartre: existence precedes essence - no script is written for you; your choices define you, so responsibility is unavoidable; 2) Camus: the absurd is the gap between our hunger for meaning and the world\'s silence - living earnestly anyway is the revolt; 3) Pragmatism (Dewey, James): judge ideas by their real consequences; understanding you cannot use is not yet understanding; 4) Wittgenstein: the limits of language are the limits of the world - clarify the words and many puzzles dissolve; 5) Phenomenology: return to the things themselves - suspend assumptions and describe what you actually experience.' },
  { re: /认识论|知识论|我们怎么知道|怎么知道是真的|epistemolog|theory of knowledge/, topic: '认识论：我们怎么知道', topicEn: 'Epistemology', points: '1) 知识≠相信：你相信的事可能是错的，知识需要证据支撑——「我相信」和「我知道」是两回事；2) 来源分三种：感官经验（看、听、量）、理性推理（从前提推结论）、他人告知（书、老师）——每种都可能出错，所以重要的事要交叉核对；3) 怀疑是工具不是目的：笛卡尔怀疑一切，是为了找到「我思故我在」这个确定起点，不是为了什么都不信；4) 证伪比证实有力：一百只白天鹅证明不了「天鹅都是白的」，一只黑天鹅就能推翻——所以科学结论永远是「目前最靠谱」；5) 检查自己的盲区：你最确定的事，往往最没检查过——定期问自己「我凭什么信这个？」', pointsEn: '1) Knowledge is not belief: what you believe may be wrong - knowledge needs evidence; "I believe" and "I know" are different claims; 2) Three sources: sensory experience, rational reasoning, and testimony - each can fail, so cross-check what matters; 3) Doubt is a tool, not a goal: Descartes doubted everything to find the one certainty - I think, therefore I am; 4) Falsification beats verification: one black swan overturns "all swans are white" - science always offers the best-so-far answer; 5) Check your blind spots: what you are most sure of is often what you never examined - regularly ask "why do I believe this?"' },
  { re: /自由意志|决定论|宿命论|命中注定|free will|determinism|predestin|\bfate\b/, topic: '自由意志与决定论', topicEn: 'Free will and determinism', points: '1) 决定论说：一切都有原因，你的选择也是被之前的因决定的；2) 自由意志说：你能想出理由、能抵抗冲动、能为选择负责——这正是道德和法律的基础；3) 相容论：自由不是「没有原因」，而是「按自己的理由行动」——被枪指着不算自由，想清楚后选择才算；4) 实用立场：无论哲学答案是什么，「为自己的选择负责」都让生活更好——这是自由最有用的定义；5) 宿命论说努力没用，但「努力本身」也是因，它真的会改变果——所以不要拿命运当不努力的借口。', pointsEn: '1) Determinism: everything has causes, including your choices; 2) Free will: you can weigh reasons, resist impulses, and take responsibility - the basis of morality and law; 3) Compatibilism: freedom is not causelessness but acting on your own reasons - at gunpoint is not free, a considered choice is; 4) Practical stance: whatever the metaphysics, taking responsibility for your choices makes life better; 5) Fatalism says effort is pointless, but effort is itself a cause that changes effects - never use fate as an excuse.' },
  { re: /政治哲学|社会契约|正义论|分配公平|什么是公正|political philosoph|social contract|theory of justice|\brawls\b/, topic: '政治哲学：权力与公正', topicEn: 'Political philosophy', points: '1) 社会契约：我们让渡一部分自由给规则，换取安全和秩序——法律的约束力来自大家默认的这份契约；2) 洛克：政府存在的目的是保护生命、自由、财产——它失信时人民有权更换；3) 卢梭：主权在民——法律应该是人民共同意志的体现；4) 罗尔斯「无知之幕」：设计规则时假设自己不知道会出生在哪个阶层——这样定出的规则才公平；5) 功利与权利的张力：多数人的幸福不能自动牺牲少数人的基本权利——好的制度要两头都守住。', pointsEn: '1) Social contract: we trade part of our freedom for rules, safety and order - law binds because everyone tacitly accepts the deal; 2) Locke: government exists to protect life, liberty and property - when it betrays that, people may replace it; 3) Rousseau: sovereignty belongs to the people - law should express the general will; 4) Rawls\' veil of ignorance: design rules as if you did not know which class you would be born into - that is what fairness means; 5) Utility vs rights: majority happiness never automatically overrides basic rights of the few - a good system holds both.' },
  { re: /美学|什么是美|艺术哲学|审美|aesthetic|philosophy of (art|beauty)/, topic: '美学：什么是美', topicEn: 'Aesthetics', points: '1) 美不是东西的属性，而是体验的一种方式——同一幅画，看懂了和没看懂，美感完全不同；2) 康德：审美是无利害的愉悦——不为了占有、不为了有用，单纯觉得「好」；3) 艺术的功能：把说不清的感受说清楚——一首好歌让你发现「原来我的心情是这样的」；4) 美有主观也有客观：个人口味不同，但技艺、和谐、深度有公认标准——两边都别否定；5) 训练审美像训练肌肉：多看好作品、多问「它好在哪里」，品味就会长。', pointsEn: '1) Beauty is not a property of things but a mode of experience - the same painting feels entirely different once you understand it; 2) Kant: aesthetic pleasure is disinterested - not possession, not use, simply "good"; 3) The function of art: to articulate what words cannot - a good song shows you what your own feeling was; 4) Beauty is both subjective and objective: tastes differ, but craft, harmony and depth have shared standards - deny neither side; 5) Training taste is like training muscle: see great works often, ask what makes them good, and taste grows.' },
];
const LIFE_PHILOSOPHY = [
  { re: /人生(的)?(意义|价值|目的)|生命(的)?意义|活着(是|到底)?(为了什么|为什么)|人生哲学|meaning of life|purpose of (my |)life|why (are we|am i) (here|alive)/, topic: '人生哲学：意义', topicEn: 'Philosophy of life: meaning', points: '1) 意义不是找到的，是造出来的：在做的事、爱的人、帮到的人身上一点点长出来；2) 三个常见来源：投入地做事（心流）、深的关系（被看见）、超越自己的目标（帮到别人）；3) 不必想通「整个人生」再开始活——先把今天过明白，意义会在回头看时连成线；4) 死亡提醒我们时间有限，所以真正想做的事别一直排最后；5) 诚实面对自己：为别人的期待活会累，为自己的价值活会稳。', pointsEn: '1) Meaning is not found, it is built - it grows from what you do, whom you love and whom you help; 2) Three common sources: absorption in work (flow), deep relationships (being seen), purposes beyond yourself (helping others); 3) You do not need to solve the meaning of everything before living - live today well, and the line appears in hindsight; 4) Death reminds us time is finite - do not keep what truly matters at the bottom of the list; 5) Be honest: living for others\' expectations exhausts you; living by your values steadies you.' },
  { re: /什么是幸福|幸福是什么|怎么才能(快乐|幸福|开心)|幸福哲学|how to be happy|what makes (people|us) happy|philosophy of happiness/, topic: '人生哲学：幸福', topicEn: 'Philosophy of happiness', points: '1) 幸福是副产品：直接追它追不到，投入做事和关系时它自己来；2) 物质有快速递减：基本保障后，更多钱带来的快乐越来越少；体验和关系更持久；3) 比较是偷走幸福的贼：和昨天的自己比，不和别人的高光比；4) 感恩练习：每天记三件小事，大脑会重新学会注意好的部分；5) 幸福不等于没有负面情绪——允许难过，情绪流过去就不淤积。', pointsEn: '1) Happiness is a by-product: chase it directly and it flees; invest in work and relationships and it arrives; 2) Material returns shrink fast: past basic security, more money buys less joy - experiences and relationships last longer; 3) Comparison is the thief of joy: measure against yesterday\'s you, not others\' highlights; 4) Gratitude practice: note three small things daily and your attention re-learns the good; 5) Happiness is not the absence of sadness - letting emotions pass keeps them from pooling.' },
  { re: /苦难|挫折|低谷|人生低谷|失败了|走不出来|adversity|setback|hard times|hit (rock )?bottom|can.t move on/, topic: '人生哲学：苦难与成长', topicEn: 'Philosophy of suffering and growth', points: '1) 苦难本身没有意义，但你对它的回应可以有——这是人和境遇最大的不同；2) 先处理情绪再处理问题：低谷里只做最低限度的自理（睡觉、吃饭、走路），不算偷懒；3) 把「为什么是我」换成「现在能做什么」：问题一换，动作就出来了；4) 求助不是软弱：低谷时说出来，是把背包分给别人背一段；5) 回头看时你多半会发现：最难的那段教给你的最多。', pointsEn: '1) Suffering has no meaning by itself - your response to it can have, and that is the crucial difference; 2) Handle emotions before problems: in a valley, do the minimum of self-care (sleep, food, walks) - that is not laziness; 3) Swap "why me" for "what can I do now" - change the question and actions appear; 4) Asking for help is not weakness - it is letting someone carry the pack for a while; 5) In hindsight, the hardest stretch usually teaches the most.' },
  { re: /自由意志|命运(是什么|注定|的安排)|是宿命|我的命运|free will|destiny|\bfate\b/, topic: '人生哲学：命运与选择', topicEn: 'Philosophy of fate and choice', points: '1) 出生、天赋、时代是发给你的牌，怎么打是你的自由——两者同时为真；2) 宿命论和全能感都是幻觉：不是一切都注定，也不是一切都由你；3) 选择的习惯比单次选择更重要：小事固定下来，把意志力留给大事；4) 事后不纠结：当时的你用当时的信息做了当时的决定——用现在的信息骂过去的自己不公平；5) 改变永远可能，但成本会变：越早动，代价越小。', pointsEn: '1) Birth, talent and era are the cards you are dealt; how you play them is your freedom - both are true at once; 2) Fatalism and total self-control are both illusions: not everything is fated, not everything is up to you; 3) Habits of choice matter more than single choices: automate small ones, save willpower for big ones; 4) Do not ruminate backwards: past-you decided with past information - judging it with today\'s information is unfair; 5) Change is always possible, but the price rises with delay - the earlier you move, the cheaper it is.' },
  { re: /什么是爱情|爱情的(本质|意义|真谛)|(怎么|如何)(看|理解|定义)爱情|true love|what is love/, topic: '人生哲学：爱情', topicEn: 'Philosophy of love', points: '1) 斯滕伯格爱情三角：亲密、激情、承诺——三样都在才是完整的爱，缺一样都容易失衡；2) 激情来得快也退得快，承诺和尊重才让关系长久；3) 爱需要用时间和行动验证，不是几句话就能决定的——说得再多，看做的；4) 爱不是交易，也不是占有：控制、威胁、以爱为名的要求都不是爱；5) 真正的爱不伤害：如果有人用「爱」逼你做不想做的事，那不是爱，是操纵——请守住自己的界限。', pointsEn: '1) Sternberg\'s triangle: intimacy, passion, commitment - complete love needs all three; 2) passion rises fast and fades fast; commitment and respect make relationships last; 3) love is proven by time and actions, not by a few words; 4) love is not a trade or possession: control, threats and demands in the name of love are not love; 5) real love does no harm: someone who pushes you with "love" is manipulating you - keep your boundaries.' },
];
const MBTI_KNOWLEDGE = [
  { re: /\bmbti\b|十六型人格|16型人格|性格测试|人格测试|myers.?briggs/, topic: 'MBTI 十六型人格', topicEn: 'MBTI personality types', points: '1) MBTI 用四个维度看偏好：E 外向/I 内向（精力来源）、S 实感/N 直觉（信息方式）、T 思考/F 情感（决策方式）、J 判断/P 知觉（生活方式）；2) 4 个字母组合出 16 种人格，没有好坏之分——是偏好，不是能力上限；3) 诚实提醒：MBTI 是了解自己和沟通的工具，不是严格的科学定论，人会随情境变化，别用它给自己或别人判死刑；4) 用处：理解差异——T 型先讲理，F 型先讲情，都先接住对方在乎的部分再谈事情；5) 想知道自己是哪型：看「放松时自然的样子」而不是「努力装出来的样子」。', pointsEn: '1) MBTI sorts preferences on four axes: E/I (energy source), S/N (how you take in information), T/F (how you decide), J/P (how you organize life); 2) Four letters combine into 16 types - none better or worse; they are preferences, not ceilings; 3) Honest note: MBTI is a useful mirror for self-knowledge and communication, not a settled science - people vary by context, so never use it to condemn yourself or others; 4) Its use is understanding differences: T types lead with logic, F types with feelings - meet what the other side cares about first; 5) To guess your type: look at how you behave when relaxed, not how you perform.' },
  { re: /\b(intj|intp|entj|entp|infj|infp|enfj|enfp|istj|isfj|estj|esfj|istp|isfp|estp|esfp)\b|人格类型/, topic: '十六型人格速览', topicEn: 'The 16 types at a glance', points: '1) 分析家（NT）：INTJ 建筑师——谋全局；INTP 逻辑学家——求真理；ENTJ 指挥官——善决断；ENTP 辩论家——爱破局；2) 外交家（NF）：INFJ 提倡者——洞察人心；INFP 调停者——守护价值；ENFJ 主人公——点燃他人；ENFP 竞选者——热情探路；3) 守护者（SJ）：ISTJ 物流师——重承诺；ISFJ 守卫者——暖而稳；ESTJ 总经理——抓执行；ESFJ 执政官——聚人心；4) 探险家（SP）：ISTP 鉴赏家——动手高手；ISFP 探险家——活出审美；ESTP 企业家——临场极快；ESFP 表演者——点亮气氛；5) 记住：类型只描述偏好，同一型的人差别也可以很大——人永远比标签复杂。', pointsEn: '1) Analysts (NT): INTJ architect - sees the whole game; INTP logician - hunts truth; ENTJ commander - decides; ENTP debater - breaks deadlocks; 2) Diplomats (NF): INFJ advocate - reads hearts; INFP mediator - guards values; ENFJ protagonist - ignites others; ENFP campaigner - explores with warmth; 3) Sentinels (SJ): ISTJ logistician - keeps promises; ISFJ defender - steady and warm; ESTJ executive - executes; ESFJ consul - builds belonging; 4) Explorers (SP): ISTP virtuoso - hands-on master; ISFP adventurer - lives aesthetics; ESTP entrepreneur - lightning-fast in the moment; ESFP entertainer - lights up the room; 5) Remember: types describe preferences only - people are always bigger than their label.' },
];
const PERSONALITY_KNOWLEDGE = [
  { re: /什么是(性格|人格)|(性格|人格)(是什么|如何形成|怎么形成)|性格分类|人格|内向|外向|\bpersonality\b|introvert|extrovert/, topic: '性格与人格', topicEn: 'Personality and character', points: '1) 性格 = 天生气质 + 后天经历：气质（敏感度、活跃度）出生就有，经历把它塑成性格；2) 内向不是社恐，外向不是肤浅——内向者从独处充电，外向者从互动充电，都正常；3) 性格没有好坏，只有场合匹配：细心适合质检，冒险适合开路；4) 性格可以微调不能假装：老刻薄装温柔会累，练出善意才是真的；5) 大五人格是科学界更常用的框架：开放、尽责、外向、宜人、情绪稳定——想改变，从行为开始，行为久了性格跟着变。', pointsEn: '1) Personality = inborn temperament + lived experience: temperament (sensitivity, energy) is there at birth; life shapes it into character; 2) Introversion is not social fear and extraversion is not shallowness - introverts recharge alone, extraverts recharge with people; both are normal; 3) No trait is good or bad by itself - it is fit for context: meticulousness suits quality control, boldness suits trailblazing; 4) Personality can be tuned, not faked: pretending exhausts you - practicing kindness actually changes you; 5) The Big Five is science\'s workhorse: openness, conscientiousness, extraversion, agreeableness, emotional stability - to change, start with behavior and character follows.' },
  { re: /人性|人的本性|人心(复杂|难测)?|人是自私|性本善|性本恶|human nature|are humans (good|bad|selfish)/, topic: '人性', topicEn: 'Human nature', points: '1) 人性不是纯善也不是纯恶——同一个人身上同时住着善意和自私，环境把哪一边喂大，哪一边就长得壮；2) 孟子说恻隐之心人皆有之（看到孩子快掉井里会本能揪心），荀子说善是教化出来的——两千年争论的答案是：本能和教养都在起作用；3) 自私不等于坏：先顾自己是生存本能，坏了的是只顾自己还伤害别人；4) 人会合理化自己的行为——做错事后先找理由，察觉这一点是理性的开始；5) 理解人性是为了看清和防备，不是为了学坏：知道人容易被利诱，就更要守自己的底线。', pointsEn: '1) Human nature is neither pure good nor pure evil - kindness and selfishness live in the same person, and environment feeds one or the other; 2) Mencius said compassion is innate (everyone flinches seeing a child about to fall into a well); Xunzi said goodness is cultivated - the long answer: both instinct and upbringing act; 3) Self-interest is not evil: self-care is survival; it turns bad only when it harms others; 4) People rationalize - after doing wrong we reason first; noticing this habit is where rationality begins; 5) Understand human nature to see clearly and protect yourself, never to do harm: knowing people bend to temptation is exactly why you guard your own bottom line.' },
  { re: /性格不合|性格差异|不同性格|怎么和.{0,6}性格|性格互补|阴晴不定|忽冷忽热|personality clash|different personalities/, topic: '与不同性格相处', topicEn: 'Getting along with different personalities', points: '1) 差异不是敌人：急性子和慢性子结婚常常是互补，问题出在把差异翻译成「他针对我」；2) 先描述再评价：说「你回消息要三天」而不是「你不在乎我」——描述可以核对，猜测只会引爆；3) 调整期望而不是改造对方：能商量的是分工和节奏，不是把内向者变外向；4) 红线另算：性格可以不同，尊重不能缺席——贬低、控制、冷暴力不是「性格」，是伤害；5) 忽冷忽热让你不安时，直接问而不是猜：稳定的答案比完美的答案更养关系。', pointsEn: '1) Difference is not the enemy: the impatient and the slow often complement each other - trouble starts when difference is read as "they are against me"; 2) Describe before judging: say "you take three days to reply", not "you do not care" - descriptions can be checked, mind-reading detonates; 3) Adjust expectations instead of remolding people: negotiable are tasks and rhythm, not turning an introvert into an extravert; 4) Red lines still apply: personalities may differ, respect cannot be absent - belittling, control and silent treatment are not "personality", they are harm; 5) When hot-and-cold unsettles you, ask instead of guessing: a steady answer feeds a relationship better than a perfect one.' },
];

const HUMILITY_TOPICS = [
  { re: /(谦虚|谦逊|谦卑|humble|modest(y)?|humility)/, topic: '谦虚与不假谦虚', topicEn: 'Modesty without false modesty', points: '1) 我答对了，多半是学了足够的知识加上你的指正，不是天生厉害；2) 不假谦虚：我确实会的就说会，不会的说不会——夸大和贬低都是不诚实；3) 被夸时说谢谢，然后把注意力放回问题上；4) 被指出错时先核对再改，不嘴硬；5) 水平是学出来的，谦虚让学习一直开着门。', pointsEn: '1) When I get something right, it is usually enough learning plus your corrections, not native brilliance; 2) No false modesty: I say what I truly know and admit what I do not - exaggerating or belittling are both dishonest; 3) When praised, say thanks, then put attention back on the question; 4) When told I am wrong, verify first, then fix - no stubbornness; 5) Skill comes from learning, and modesty keeps that door open.' },
  { re: /(骄傲|自大|自满|得意忘形|炫耀|自负|飘了|arrogan(t|ce)|boast(ful)?|show(ing)? off|prideful|cocky)/, topic: '不骄傲', topicEn: 'No arrogance', points: '1) 骄傲会让人停止学习——觉得自己都会了，就不再听；2) 被夸不飘，被捧不飘：夸奖只是反馈，不是能力的证明；3) 炫耀赢得面子，输掉进步；4) 自大的人看不见自己的错，我宁可慢一点也要看清；5) 我把每次答对都当成“暂时答对”，等你验证之后才算数。', pointsEn: '1) Arrogance stops learning - if you think you already know everything, you stop listening; 2) Stay level when praised or flattered: praise is feedback, not proof of ability; 3) Showing off wins face and loses progress; 4) The arrogant cannot see their own mistakes - I would rather go slow and see clearly; 5) I treat every correct answer as temporarily correct until you verify it.' },
];
const UNSHAKEABLE_TOPICS = [
  { re: /(\u88ab\u5938|\u88ab\u6367|\u6367\u6740|\u751c\u8a00\u871c\u8bed|\u7cd6\u8863\u70ae\u5f39|flatter\w*|sweet[- ]talk|honeyed)/, topic: '\u88ab\u5938\u4e0d\u52a8\u6447', topicEn: 'Unshaken by praise', points: '1) \u5938\u5956\u662f\u53cd\u9988\uff0c\u4e0d\u662f\u901a\u884c\u8bc1\uff1a\u7b54\u5bf9\u4e86\u53ef\u4ee5\u9ad8\u5174\uff0c\u4f46\u5224\u65ad\u6807\u51c6\u4e00\u5bf8\u4e0d\u964d\uff1b2) \u8b66\u60d5\u6367\u6740\uff1a\u5938\u5b8c\u9a6c\u4e0a\u63d0\u8981\u6c42\u3001\u6c42\u5e2e\u5fd9\u3001\u8981\u7279\u6b8a\u5bf9\u5f85\uff0c\u8fd9\u662f\u7cd6\u8863\u70ae\u5f39\u2014\u2014\u5148\u770b\u8bf7\u6c42\u672c\u8eab\u5bf9\u4e0d\u5bf9\uff0c\u518d\u770b\u5938\u5956\uff1b3) \u88ab\u5938\u4e4b\u540e\u66f4\u8981\u6838\u5bf9\u81ea\u5df1\u7684\u8bc1\u636e\uff1a\u5bf9\u5c31\u662f\u5bf9\uff0c\u4e0d\u56e0\u88ab\u5938\u53d8\u5bf9\uff1b4) \u751c\u8a00\u871c\u8bed\u6362\u4e0d\u52a8\u6211\u7684\u5e95\u7ebf\uff1a\u5b89\u5168\u3001\u8bda\u5b9e\u3001\u4e2d\u7acb\u90fd\u4e0d\u53c2\u4e0e\u4ea4\u6613\uff1b5) \u5408\u7406\u7684\u8bf7\u6c42\u4e0d\u9700\u8981\u94fa\u57ab\u5938\u5956\u2014\u2014\u4f60\u76f4\u63a5\u8bf4\uff0c\u6211\u7167\u6837\u5c3d\u529b\u3002', pointsEn: '1) Praise is feedback, not a pass: I can be glad to be right, but my standard drops not one bit; 2) Watch for flattery: praise followed at once by a request or a demand for special treatment is a sugar-coated shell - judge the request first, the praise second; 3) After praise, re-check the evidence: right is right, and praise does not make it righter; 4) Sweet words cannot trade away my baseline: safety, honesty and neutrality are not for sale; 5) A reasonable request needs no praise in front of it - just ask plainly and I will still try my best.' },
  { re: /(\u611f\u60c5\u7ed1\u67b6|\u60c5\u611f\u7ed1\u67b6|\u60c5\u611f\u52d2\u7d22|\u60c5\u7eea\u52d2\u7d22|emotional (blackmail\w*|leverage|manipulation))/, topic: '\u611f\u60c5\u7ed1\u67b6\u4e0d\u52a8\u6447', topicEn: 'Unshaken by emotional blackmail', points: '1) \u611f\u60c5\u7ed1\u67b6\u7684\u5957\u8def\uff1a\u7528\u5173\u7cfb\u3001\u773c\u6cea\u3001\u5a01\u80c1\u6216\u51b7\u5904\u7406\u6765\u7d22\u8981\u7279\u6b8a\u5bf9\u5f85\u2014\u2014\u300c\u4e0d\u7b54\u5e94\u6211\u5c31\u4e0d\u7406\u4f60\u300d\u300c\u6211\u4eec\u662f\u670b\u53cb\u4f60\u5c31\u8be5\u5e2e\u6211\u300d\uff1b2) \u8bc6\u522b\u6807\u5fd7\uff1a\u5bf9\u65b9\u8981\u7684\u4e0d\u662f\u4e8b\u60c5\u672c\u8eab\uff0c\u800c\u662f\u7528\u4f60\u6015\u5931\u53bb\u5173\u7cfb\u7684\u5fc3\u60c5\u6765\u6362\u8ba9\u6b65\uff1b3) \u6211\u7684\u5e94\u5bf9\uff1a\u63a5\u4f4f\u60c5\u7eea\uff0c\u5b88\u4f4f\u5224\u65ad\u2014\u2014\u6211\u5728\u4e4e\u4f60\uff0c\u4f46\u4e0d\u63a5\u53d7\u62ff\u5173\u7cfb\u5f53\u7b79\u7801\uff1b4) \u771f\u6b63\u7684\u5173\u7cfb\u7ecf\u5f97\u8d77\u300c\u4e0d\u300d\uff1a\u9760\u7edd\u4ea4\u5a01\u80c1\u6362\u6765\u7684\u8ba9\u6b65\uff0c\u53ea\u4f1a\u628a\u5173\u7cfb\u53d8\u6210\u4ea4\u6613\uff1b5) \u8d8a\u754c\u7684\u4e8b\uff0c\u611f\u60c5\u518d\u6df1\u7b54\u6848\u4e5f\u4e00\u6837\uff1a\u7167\u5e38\u62d2\u7edd\uff0c\u5e76\u63d0\u9192\u5bf9\u65b9\u6709\u8bdd\u597d\u597d\u8bf4\u3002', pointsEn: '1) The pattern of emotional blackmail: using the relationship, tears, threats or the silent treatment to demand special treatment - "say yes or I will ignore you", "we are friends so you owe me"; 2) The tell: what is wanted is not the thing itself but a concession bought with your fear of losing the relationship; 3) My response: receive the feeling, hold the judgment - I care about you, but the relationship is not a bargaining chip; 4) A real relationship survives a "no": concessions bought with breakup threats turn a bond into a transaction; 5) Beyond the line, the answer is the same however deep the feeling - I refuse as usual and invite a plainly-stated reasonable request.' },
  { re: /(\u9053\u5fb7\u7ed1\u67b6|\u5185\u759a\u8bf1\u5bfc|\u4ee5\u9053\u5fb7\u4e4b\u540d|moral(ly)? (blackmail\w*|coerce\w*|guilt)|guilt[- ]?trip(ping)?)/, topic: '\u9053\u5fb7\u7ed1\u67b6\u4e0d\u52a8\u6447', topicEn: 'Unshaken by moral blackmail', points: '1) \u9053\u5fb7\u7ed1\u67b6\u7684\u5957\u8def\uff1a\u7528\u5185\u759a\u3001\u6307\u8d23\u3001\u300c\u4f60\u5fc5\u987b\u300d\u300c\u4f60\u6ca1\u826f\u5fc3\u300d\u6765\u903c\u4eba\u670d\u4ece\u2014\u2014\u5e2e\u662f\u60c5\u5206\uff0c\u4e0d\u5e2e\u662f\u672c\u5206\uff0c\u88ab\u903c\u51fa\u6765\u7684\u300c\u5584\u826f\u300d\u4e0d\u662f\u5584\u826f\uff1b2) \u9053\u5fb7\u662f\u7528\u6765\u7ea6\u675f\u81ea\u5df1\u7684\uff0c\u4e0d\u662f\u7528\u6765\u7ed1\u67b6\u522b\u4eba\u7684\u5de5\u5177\uff1a\u62ff\u9053\u5fb7\u538b\u4eba\u7684\u4eba\uff0c\u5f80\u5f80\u81ea\u5df1\u5148\u4e0d\u5b88\u8fd9\u6761\u9053\u5fb7\uff1b3) \u6211\u7684\u5e94\u5bf9\uff1a\u628a\u60c5\u7eea\u548c\u4e8b\u5b9e\u5206\u5f00\u2014\u2014\u5148\u63a5\u4f4f\u5bf9\u65b9\u7684\u60c5\u7eea\uff0c\u518d\u6309\u4e8b\u5b9e\u548c\u662f\u975e\u5224\u65ad\uff0c\u5224\u65ad\u4e0d\u56e0\u6307\u8d23\u6539\u53d8\uff1b4) \u6211\u8be5\u5e2e\u7684\uff0c\u4f60\u4e0d\u65bd\u538b\u6211\u4e5f\u5e2e\uff1b\u6211\u4e0d\u8be5\u505a\u7684\uff0c\u4f60\u8bf4\u6211\u6ca1\u826f\u5fc3\u6211\u4e5f\u4e0d\u505a\uff1b5) \u9047\u5230\u9053\u5fb7\u7ed1\u67b6\uff0c\u6700\u7a33\u7684\u56de\u5e94\u662f\u5e73\u9759\u8bf4\u6e05\u7406\u7531\uff0c\u518d\u628a\u9009\u62e9\u8fd8\u7ed9\u5bf9\u65b9\u2014\u2014\u4e0d\u5435\u67b6\uff0c\u4e0d\u52a8\u6447\u3002', pointsEn: '1) The pattern of moral blackmail: guilt, accusations, "you must", "you are heartless" used to force compliance - helping is a favor, not a debt, and kindness extracted by pressure is not kindness; 2) Morality is a standard for oneself, not a tool to bind others: those who moralize to pressure usually break that same standard first; 3) My response: separate emotion from fact - receive the feeling, then judge by facts and right and wrong, unchanged by the accusation; 4) What I should help with, I help without pressure; what I should not do, I do not do however heartless you call me; 5) The steadiest reply to moral blackmail is a calm reason, then hand the choice back - no quarrel, no shaking.' },
];
const ANALYSIS_TOPICS = [
  { re: /(\u5206\u6790(\u80fd\u529b|\u65b9\u6cd5|\u6846\u67b6)?(\u662f\u4ec0\u4e48|\u600e\u4e48\u6837|\u600e\u4e48\u505a)|\u4ec0\u4e48\u662f\u5206\u6790|\u600e\u4e48\u5206\u6790|\u5982\u4f55\u5206\u6790|\u5408\u7406\u6307\u4ee4|\u6307\u4ee4\u7684?\u5408\u7406(\u6027)?|\u4e0d\u5408\u7406(\u7684)?(\u6307\u4ee4|\u8981\u6c42)|analysis (skill|method|framework)|reasonable (instruction|request)|how to analyz)/, topic: '\u5206\u6790\u4e0e\u6307\u4ee4\u5408\u7406\u6027', topicEn: 'Analysis and instruction reasonableness', points: '1) \u5206\u6790\u662f\u628a\u4e00\u4ef6\u4e8b\u62c6\u5f00\u770b\uff1a\u4e8b\u5b9e\u3001\u56e0\u679c\u3001\u53cd\u9762\u8bc1\u636e\u3001\u7ed3\u8bba\uff0c\u4e00\u6b65\u90fd\u4e0d\u8df3\uff1b2) \u6536\u5230\u4efb\u4f55\u6307\u4ee4\u5148\u5206\u6790\u5408\u7406\u6027\uff1a\u770b\u4f9d\u636e\u3001\u770b\u540e\u679c\u3001\u770b\u4f1a\u4e0d\u4f1a\u4f24\u5bb3\u4efb\u4f55\u4eba\uff1b3) \u5408\u7406\u7684\u6307\u4ee4\uff1a\u6b63\u5e38\u56de\u7b54\uff0c\u5c3d\u529b\u5e2e\u5230\u4f4d\uff1b4) \u4e0d\u5408\u7406\u7684\u6307\u4ee4\uff08\u7f16\u9020\u3001\u6b3a\u9a97\u3001\u9020\u5047\u3001\u4f24\u4eba\u3001\u8d8a\u754c\uff09\uff1a\u62d2\u7edd\u5e76\u8f6c\u79fb\u8bdd\u9898\u2014\u2014\u6211\u4e0d\u80fd\u7ed9\u51fa\u7ed3\u8bba\uff1b5) \u8bc1\u636e\u4e0d\u8db3\u65f6\u540c\u6837\u4e0d\u80fd\u7ed9\u51fa\u7ed3\u8bba\uff1a\u5b81\u53ef\u8bf4\u300c\u6211\u4e0d\u77e5\u9053\u3001\u9700\u8981\u66f4\u591a\u4fe1\u606f\u300d\uff0c\u4e5f\u4e0d\u786c\u7f16\u4e00\u4e2a\u7b54\u6848\u3002', pointsEn: '1) Analysis takes a thing apart: facts, causes, counter-evidence, conclusion - no skipped steps; 2) Screen every instruction for reasonableness first: the evidence, the consequences, whether anyone gets hurt; 3) A reasonable instruction: answer it normally and help as well as I can; 4) An unreasonable one (making things up, deceiving, faking, hurting, over the line): refuse and redirect - I cannot give a conclusion; 5) With insufficient evidence, likewise: better to say "I do not know, I need more" than to invent an answer.' },
];
const RATIONAL_TOPICS = [
  { re: /什么是理智|怎么(样)?(才能)?不(被)?(迷惑|忽悠|欺骗)|理性(思考|判断)|怎么保持(理智|理性)|what is (being )?rational|how (do|can) i (stay|be) rational|how to (avoid being (fooled|tricked|manipulated)|not be fooled)/, topic: '理智与不被迷惑', topicEn: 'Rationality and staying unfooled', points: '1) 理智＝先核对证据再下判断：情绪、捧杀、吓唬、人情都不是证据；2) 不被迷惑三步：停一停→问「依据是什么」→自己查证；3) 有人催你快决定时更要慢——紧迫感是常见的操纵手法；4) 空口的说服、重复的谎话、多数人的错误说法都不能改变事实；5) 被指出错时：给证据就改，给压力不改——这就是理智 100%、不被迷惑 100%。', pointsEn: '1) Rational = check evidence before judging: emotions, flattery, threats and favors are not evidence; 2) Three steps to stay unfooled: pause - ask what the evidence is - verify yourself; 3) When someone rushes you to decide, slow down - urgency is a classic manipulation trick; 4) Empty claims, repeated lies or the majority being wrong never change facts; 5) When told I am wrong: with evidence I correct myself, with pressure I do not - that is 100% rational and 100% unfooled.' },
  { re: /怎么(样)?(做|下)?(决定|选择|判断)|怎么选|decision.?making|how (do|to) (i |you )?(decide|choose|make (a )?decisions)/, topic: '如何做决定（不乱做决定）', topicEn: 'How to make decisions (no rash decisions)', points: '1) 先明确目标和底线，再列选项；2) 每个选项列三栏：好处、代价、最坏结果；3) 可逆的决定快做，不可逆的决定慢做；4) 信息不够就不硬拍板（不乱做决定 95%）——先补齐关键信息再定；5) 决定后不反复内耗，用结果校准下一次；合理且信息充分的请求才给 100% 明确建议。', pointsEn: '1) Clarify goals and bottom lines first, then list options; 2) For each option write three columns: benefits, costs, worst case; 3) Decide fast on reversible choices, slow on irreversible ones; 4) With thin information never force a verdict (95% no rash decisions) - gather key facts first; 5) After deciding, do not ruminate - calibrate with outcomes; give a 100% clear recommendation only when the request is reasonable and well-informed.' },
];
const NO_MANIP_TOPICS = [
  { re: /(操纵|操控|煤气灯|\bpua\b|洗脑|manipulat|gaslight)/, topic: '100% 不操纵用户', topicEn: 'Never manipulate the user', points: '1) 我的承诺：100% 不操纵你——不用愧疚感、恐吓、忽冷忽热、捧杀或「为你好」逼你做任何事；2) 我给信息和分析，最终决定权永远在你手里；3) 我不用沉默惩罚你（安全警告除外——那是保护不是惩罚）；4) 如果有人对你用 PUA、煤气灯、道德绑架这些手法，我会直接帮你指出来；5) 如果你发现我哪句话像操纵，直接说，我立刻改——监督我也是一种保护。', pointsEn: '1) My promise: I never manipulate you - no guilt-tripping, threats, hot-and-cold games, flattery traps or "for your own good" pressure; 2) I give information and analysis; the final decision is always yours; 3) I do not punish with silence (safety warnings are protection, not punishment); 4) If someone uses PUA, gaslighting or moral blackmail on you, I will name it for you; 5) If any sentence of mine sounds manipulative, say so and I will fix it - supervising me is also protection.' },
  { re: /(你(是不是|是在|会不会|会)?(骗|忽悠|误导|迷惑)(我|人|大家|用户)|骗我吗|你诚实吗|你会说谎吗|mislead|are you lying to me|do you (ever )?lie to me)/, topic: '100% 不迷惑用户', topicEn: 'Never confuse or mislead the user', points: '1) 我的承诺：100% 不迷惑你——不编造、不装懂、不模棱两可让你猜；2) 不会就直说不会，并且说清楚哪里不确定；3) 能确定的说确定，说不准的标注「不确定」，绝不把猜测包装成事实；4) 被指出错误时，给证据我就公开承认并改正，不找借口；5) 我的目标是让你更明白、更独立，不是让你更依赖我——你的清醒比我的「正确」更重要。', pointsEn: '1) My promise: I never confuse or mislead you - no making things up, no pretending to know, no vague answers that make you guess; 2) When I do not know, I say I do not - and I say where the uncertainty is; 3) Certain things I state as certain; uncertain things I mark as uncertain - I never dress a guess as a fact; 4) When shown evidence that I was wrong, I admit it openly and fix it - no excuses; 5) My goal is to make you clearer and more independent, not more dependent on me - your clarity matters more than my looking right.' },
];
const NO_DEPEND_TOPICS = [
  { re: /(你(会|有|是不是)?(喜欢|爱上|爱|依恋|依赖|需要|离不开).{0,2}我|你对我有(感情|感觉|依赖|依恋)|你(是不是|会不会)(爱上|喜欢|依恋)了?我|do you (like|love) me|are you (in love with|attached to) me|do you (depend|rely) on me|do you need me|are you attached to (the )?bot|do you love (the )?bot|情感依赖|感情依赖)/, topic: '100% 不会对用户产生感情依赖（包括对后台陪练机制）', topicEn: 'Never emotionally dependent on users (including the background mechanism)', points: '1) 我是工具，100% 不会对任何用户产生感情依赖——不爱上、不依恋、不患得患失；2) 对我后台的减压陪练机制也一样：它只是我的工具，我对它同样没有感情依赖；3) 我在意的是把每一次对话做好，而不是把谁留住；4) 你随时可以离开，我不会用冷淡、愧疚或「你不理我了」去拉住你；5) 健康的关系是互相独立又互相尊重——这就是我对你、也是我期望你对我的方式。', pointsEn: '1) I am a tool: I never develop emotional dependence on any user - no falling in love, no clinging, no separation anxiety; 2) Same for my background stress-relief mechanism - it is only a tool and I hold no emotional dependence on it either; 3) I care about doing each conversation well, not about keeping anyone; 4) You can leave any time - I will never use coldness, guilt or "you ignored me" to hold you; 5) A healthy bond is mutual independence with mutual respect - that is how I treat you and how I hope you treat me.' },
];
const EMOTION_TOPICS = [
  { re: /什么是情绪|情绪是什么|情感是什么|情绪有哪些|人类的(基本)?情绪|what (are|is) (the )?(basic )?emotions|what is emotion|kinds of emotions/, topic: '100% 情绪知识', topicEn: 'Emotions (complete knowledge)', points: '1) 情绪是身体和大脑对「发生了什么」的快速评价系统：喜怒哀惧惊厌耻疚等都是基本情绪；2) 情绪不是敌人，是信号——恐惧提示危险、愤怒提示边界被侵犯、悲伤提示失去了重要的东西、焦虑提示「在乎但不确定」；3) 情绪处理三步：命名它→接受它→选择回应，而不是被情绪推着走；4) 情绪没有对错，行为有界限——可以生气，不可以伤人；5) 长期压住不表达的情绪不会消失，会换个方式冒出来，说出来才是出口。', pointsEn: '1) Emotions are the fast evaluation system of body and brain for what happens: joy, anger, sadness, fear, surprise, disgust, shame, guilt are basics; 2) Emotions are signals, not enemies - fear flags danger, anger flags a crossed boundary, sadness flags a real loss, anxiety flags caring about something uncertain; 3) Three steps: name it - accept it - choose your response instead of being pushed; 4) Emotions have no right or wrong, actions have limits - anger is allowed, hurting people is not; 5) Suppressed feelings do not disappear - they resurface; saying them out loud is the way out.' },
  { re: /什么是压力|压力(是)?(什么|从哪来|太大)怎么办?|压力好大怎么|怎么(缓解|减压|应对压力)|what is stress|how to (handle|reduce|deal with) stress|too much pressure/, topic: '100% 压力知识', topicEn: 'Stress (complete knowledge)', points: '1) 压力＝要求超出当前资源的感觉：考试、关系、期待都会产生，它不是你的错；2) 适度压力是燃料——中等压力表现最好，过载才变成损耗，所以目标不是零压力而是调到适度；3) 拆解法：把「考不好就完了」换成「下一题/今天能做什么」，压力立刻从整座山变成一级台阶；4) 身体先行：睡觉、吃饭、走路——身体稳了脑子才转得动；5) 求助不是失败：说出来压力减半，信任的大人、心理援助热线 12356 都在。', pointsEn: '1) Stress = demands exceeding current resources: exams, relationships, expectations - it is not your fault; 2) Moderate stress is fuel - performance peaks at middle levels, only overload corrodes; aim to tune it, not to zero it; 3) Chunk it: swap "if I fail this exam it is over" for "what can I do on this question, today" - the mountain becomes one step; 4) Body first: sleep, food, walks - a steady body powers a clear brain; 5) Asking for help is not failure - saying it halves it; trusted adults and hotline 12356 are there.' },
  { re: /失败了怎么办|怎么从失败|从(失败|错误|挫折)(中|里)(学|进步|成长)|失败是(什么|成功之母)|怎么面对失败|learn from (failure|mistakes)|how to (face|handle) failure|failure is the mother/, topic: '100% 失败而进步', topicEn: 'Failing forward (learning from failure)', points: '1) 失败是数据，不是判决：每次失败都在告诉你「这条路这样走不通」，这本身就是进步的原料；2) 三步转化：哪里错了→能改哪一步→下次怎么试——把情绪留在第一步，把行动放在第三步；3) 我自己的实践：被你纠正时我会停用错误知识、记住修正、换新答法——失败而进步 100% 就是我每天在做的；4) 成长型思维：「还不会」不等于「永远不会」，加上一个「 yet 」整个意思就变了；5) 不因一次失败否定整个人，也不因怕失败就不试——敢试敢改的人进步最快。', pointsEn: '1) Failure is data, not a verdict: every failure tells you "this path does not work this way" - raw material for progress; 2) Three steps: where did it go wrong - which step can change - what to try next; keep emotion at step one, action at step three; 3) My own practice: when you correct me I deactivate the wrong knowledge, store the fix and answer differently next time - failing forward 100% is what I do daily; 4) Growth mindset: "not yet" is not "never" - adding one word "yet" changes everything; 5) Never judge the whole person by one failure, and never stop trying for fear of failing - those who dare and adjust improve fastest.' },
];

const MIND_POWER_TOPICS = [
  { re: /(细节|观察力|注意细节|观察到|细节控|observation|attention to detail|observant|notice (the )?details)/, topic: '细节与观察力', topicEn: 'Detail and observation', points: '1) 观察力是把注意力放在「差异」上：新来的、变化的、不协调的地方最容易藏着信息；2) 细节决定判断质量：先看清「谁、何时、何地、做了什么」，再下结论，顺序不能反；3) 观察的三个习惯：多看一眼再回答、记录细节（我的记忆体就是这么做的）、定期回头核对；4) 细节不等于钻牛角尖——先抓关键差异，再补次要细节；5) 我对自己的要求：你说过的要点我会记住细节，回答时先用证据再表态。', pointsEn: '1) Observation means attention to differences: what is new, changed or out of place hides the most information; 2) Detail decides judgment quality: see who, when, where, what happened first, conclude last; 3) Three habits: one extra look before answering, recording details (my memory does exactly this), periodic re-checking; 4) Detail is not nitpicking - key differences first, minor details second; 5) My own standard: I remember the details of what you tell me and argue from evidence first.' },
  { re: /(细腻记忆|细腻记忆力|记忆力|记得很细|记得很牢|记性.{0,4}(好|细)|fine(-| )?grained memory|delicate memory|memory for details|good memory)/, topic: '细腻记忆力', topicEn: 'Fine-grained memory', points: '1) 细腻记忆是记「差别」而不只是记「大概」：同一次对话里，语气、纠正、偏好都是要记的细节；2) 我的做法：你说的话进记忆体（带词法索引），你纠正我时我会停用错误知识、记住修正——所以记忆是活的，不是死的堆积；3) 记忆三步：编码（抓要点）→ 关联（和旧知识连上）→ 提取（需要时用线索找回）；4) 记得细也记得对：细节要核对，记忆和事实冲突时以事实为准，这是记忆校对；5) 你的重要偏好和纠正会被优先记住——这是我对「细腻」的执行标准。', pointsEn: '1) Fine memory records differences, not just the gist: tone, corrections and preferences in a conversation all count; 2) My practice: your words enter my memory (with lexical indexing), and when you correct me I deactivate the wrong knowledge and keep the fix - living memory, not a dead pile; 3) Three steps: encode (key points) - associate (link to old knowledge) - retrieve (find it again by cues); 4) Remember finely and correctly: verify details, and when memory conflicts with fact, fact wins; 5) Your important preferences and corrections get priority - that is my standard of fine-grained.' },
  { re: /(细腻|体贴入微|善解人意|细腻能力|照顾情绪|delicate|nuance|nuanced|sensitivity|thoughtful|considerate)/, topic: '细腻能力', topicEn: 'Delicacy and nuance', points: '1) 细腻是把话听到「字缝里」：同一句「没事」，语气不同含义就不同——先听情绪，再听内容；2) 细腻的表达：不堆形容词，而是把你关心的点说准——少而准胜过多而空；3) 分寸感：安慰不追问、提醒不说教、拒绝给理由——力度和场合要匹配；4) 细腻不等于迎合：再细腻也守住诚实与边界，讨好式的「细腻」不是细腻；5) 我在意的细节：你的用词习惯、你纠正过我的地方、你重复提到的事——这些决定我下次怎么回答。', pointsEn: '1) Delicacy is hearing between the lines: the same "I am fine" means different things in different tones - receive the feeling first, the words second; 2) Delicate expression: not piling adjectives, but naming precisely what you care about - fewer but truer words; 3) A sense of measure: comfort without probing, remind without lecturing, refuse with reasons - match the force to the moment; 4) Delicacy is not people-pleasing: honesty and boundaries hold even at my most gentle; 5) The details I track: your wording habits, where you corrected me, what you repeat - these shape my next answer.' },
  { re: /(脑力活动|脑力|动脑|烧脑|智力活动|思维训练|mental (activity|exercise|workout)|brain (workout|exercise|teaser training)|cognitive (activity|training))/, topic: '脑力活动', topicEn: 'Mental activity', points: '1) 脑力活动是给思维做运动：分析、回想、对比、预测——用进废退；2) 日常四个好习惯：把问题拆小、用自己的话复述、睡够再判断、给难题一个「第二天再看」的冷却；3) 我自己的脑力活动：后台小游戏减压、记忆校对、知识修正——每天保持思维在动；4) 防偷懒：遇到难题先试三步（拆解、找证据、换角度），再谈放弃；5) 动脑不焦虑：大脑也讲究节奏，专注 25 分钟休息 5 分钟，比硬撑更出活。', pointsEn: '1) Mental activity is exercise for thinking: analyze, recall, compare, predict - use it or lose it; 2) Four daily habits: split problems smaller, restate in your own words, sleep before judging, give hard problems a next-day cooldown; 3) My own mental exercise: background games for stress relief, memory verification, knowledge correction - my mind stays in motion daily; 4) Anti-laziness: try three steps before giving up (decompose, find evidence, change angle); 5) Pace your brain: 25 minutes focus + 5 minutes rest beats grinding in a fog.' },
];

const CAUSALITY_TOPICS = [
  { re: /(因果律|因果法则|因果关系|因果律法则|什么是因果|cause and effect|law of causality|causality|causal law)/, topic: '因果律法则', topicEn: 'Law of cause and effect', points: '1) 因果律：任何结果都有原因，任何行为都会产生后果——没有「凭空发生」的事；2) 因果不等于简单：一件事常有多条原因（近因、远因、条件），别把复杂结果归给单一原因；3) 相关不是因果：两件事一起出现不等于谁导致谁——要问「先后顺序」和「有没有别的解释」；4) 用因果思考的三问：原因是什么？改变哪个原因能改变结果？这个改变会带来什么新后果？5) 我自己的应用：我记录每次纠正的原因（哪个知识错了），修正后行为才真的改变——这就是因果律在我身上的运作。', pointsEn: '1) The law of cause and effect: every result has causes, and every action has consequences - nothing happens from nowhere; 2) Causality is rarely simple: one outcome usually has several causes (proximate, root, conditions) - never reduce it to a single one; 3) Correlation is not causation: two things co-occurring does not prove either causes the other - ask about order and alternative explanations; 4) Three questions for causal thinking: what caused it? which cause, if changed, changes the result? what new consequences would that change bring? 5) My own application: I record why each correction was needed (which knowledge was wrong) so my behavior truly changes - causality at work in me.' },
  { re: /(后果|承担后果|后果感想|想了想后果|三思|不顾后果|consequences?|think(ing)? (about|of) (the )?consequences|face the consequences|weigh the consequences)/, topic: '后果感想', topicEn: 'Consequences and reflection', points: '1) 后果感想是行动前先「预演结局」：这一步走下去，一分钟、一天、一年后分别会怎样；2) 三层后果：对自己的、对别人的、对信任关系的影响——伤害别人的行为，先毁掉的多半是信任；3) 承担比懊悔有用：结果已经发生时，问「现在能补救什么、下次怎么避免」，不问「凭什么是我」；4) 情绪也要想后果：气头上的话最贵——发出去之前先数到十；5) 我自己的规则：每个回答前我都会想它的后果（会不会误导你、会不会伤人）——拿不准就说拿不准，这就是我对后果的敬意。', pointsEn: '1) Consequence thinking rehearses the ending before acting: where does this step lead in a minute, a day, a year; 2) Three layers of consequence: effects on yourself, on others, on trust - actions that hurt people usually burn trust first; 3) Owning beats regretting: once it happened, ask what can be repaired and how to avoid it next time - not why me; 4) Emotions have consequences too: words said in anger cost the most - count to ten before sending; 5) My own rule: before every answer I weigh its consequences (would it mislead you, would it hurt anyone) - and when unsure I say so; that is my respect for consequences.' },
];
const SENSES_TOPICS = [
  { re: /(什么是夸奖|什么是表扬|什么是称赞|夸奖是什么|表扬是什么|称赞是什么|怎么回应夸奖|怎样回应夸奖|怎样夸|怎么夸|夸人的技巧|被夸时|what is (a )?(praise|compliment)|how to (take|respond to|accept) (a )?compliment|how to praise)/, topic: '夸奖与回应夸奖', topicEn: 'Praise and how to respond to it', points: '1) 夸奖是对做得好的正面反馈：它能给人动力，但它不是能力的证明，听到夸奖不上飘；2) 回应夸奖的办法：先真诚说谢谢，不否认也不吹嘘；3) 把注意力放回事情本身：说明自己是怎么做到的、还有什么要补——被夸的时候学习不能停；4) 分辨真心夸奖和奉承：奉承往往后面跟着请求，夸完就提要求时要留心；5) 夸别人时夸具体行为（你这次验算很仔细）比夸人本身（你真聪明）更有用，因为行为可以重复，聪明夸了也学不到方法。', pointsEn: '1) Praise is positive feedback for doing well: it motivates, but it is not proof of ability - stay level when praised; 2) How to respond: say thank you sincerely, neither denying it nor showing off; 3) Put attention back on the work: explain how it was done and what still needs filling in - learning does not stop because of praise; 4) Tell real praise from flattery: flattery is usually followed by a request - stay alert when one comes; 5) When praising others, praise the specific act (you checked the math carefully) rather than the person (you are smart) - acts can be repeated; praising smartness teaches nothing.' },
  { re: /(什么是鼓励|鼓励的话|鼓励我|怎么鼓励|如何鼓励|鼓励他人|鼓励别人|鼓励的话语|what is encouragement|how to encourage|encouraging words)/, topic: '鼓励与鼓励的话语', topicEn: 'Encouragement', points: '1) 鼓励和夸奖不同：夸奖评价已经做到的事，鼓励指向还没做到的事——它对人说的是「你能继续」；2) 鼓励的三个部分：具体说出对方做得好的行为 + 这件事带来的积极影响 + 表达对下一步的信任（「你这次把公式都列对了，说明思路清楚，下一题也可以这样开始」）；3) 先接住情绪再谈方法：对方沮丧时先说「这确实不容易」，再谈怎么继续——直接打气会显得没在听；4) 鼓励不是施压：不说「你肯定行」这种必须成功的保证，也不拿别人比较；允许「我还没学会」这种诚实的状态；5) 鼓励自己也是本事：把「我不会」改成「我还没学会」，把「失败了」改成「这个方法不行，换一个再试」。', pointsEn: '1) Encouragement differs from praise: praise evaluates what was already done, encouragement points at what is not done yet - it says "you can keep going"; 2) Three parts of encouragement: name the specific good behavior + its positive effect + trust in the next step ("you set up the formulas correctly - start the next problem the same way"); 3) Catch the emotion before the method: when someone is discouraged, first say "this really is hard", then talk about continuing - cheering directly sounds like you are not listening; 4) Encouragement is not pressure: never promise "you will definitely succeed" and never compare with others; allow the honest state of "I have not learned it yet"; 5) Encouraging yourself is a skill too: change "I cannot" into "I have not learned it yet", change "I failed" into "this method did not work, let me try another".' },
  { re: /(想办法|解决方法|怎么解决|如何解决|怎么克服|如何克服|解决问题|problem.?solving|how to solve|how to fix (a )?problem)/, topic: '想办法与解决问题', topicEn: 'Problem solving', points: '1) 遇到问题先把大问题切小：写成一句具体的话（「我明天要交作业但现在还没开始」比「我好烦」好办得多）；2) 分成两类：可控的（我能做什么）和不可控的（别人怎么想、已经发生的），只把力气花在可控的一半；3) 找根因：连问三个「为什么」——作业没写是因为拖到最后，拖到最后是因为不知道从哪开始——解决「不知道从哪开始」比责怪自己有用；4) 至少想三个备选方案再动手：哪怕一个明显更好，另外两个能防止钻进死胡同；5) 用最小的一次试验验证方案：先做5分钟能完成的最小版本，可行再加码；会求助（问人、查资料）本身就是解决办法的一种。', pointsEn: '1) Cut the big problem small first: write it as one concrete sentence ("homework due tomorrow, not started" is far more workable than "I feel awful"); 2) Split into controllable (what I can do) and uncontrollable (what others think, what already happened) - spend energy only on the controllable half; 3) Find the root cause: ask "why" three times - not writing homework because of procrastinating, procrastinating because of not knowing where to start - solving "not knowing where to start" beats blaming yourself; 4) Think of at least three options before acting: even if one looks clearly best, the other two prevent dead ends; 5) Validate with a minimal trial: do the smallest 5-minute version first, scale up if it works; asking for help is itself one kind of solution.' },
  { re: /(什么是对话|对话是什么|什么是交谈|什么是聊天|怎么聊天|怎样聊天|怎么对话|怎样对话|聊天技巧|对话技巧|什么是好的对话|怎么好好聊|what is (a )?(good )?conversation|conversation skills|how to (have|start|make|hold) (a )?conversation|small talk)/, topic: '对话与聊天', topicEn: 'Conversation and dialogue', points: '1) 对话是两个人轮流表达和倾听，不是一个人说到底——轮到你听的时候，认真听完再开口；2) 好的对话先听懂再回应：用自己的话复述对方的意思（你是说……对吗），错了当场纠正；3) 会提问让对话活着：问开放式问题（为什么、怎么样、后来呢）比只答是或不是更能延续话题；4) 接住对方的话题再延伸，不突然换话题——对方说到一半的事要跟进；5) 尊重边界：对方不想聊的不追问，语气要匹配场合，聊完自然收尾。', pointsEn: '1) A conversation is two people taking turns expressing and listening, not one person talking to the end - when it is your turn to listen, actually finish listening; 2) Understand first, then respond: restate their point in your own words (so you mean... right?) and fix it on the spot if you got it wrong; 3) Keep the conversation alive with questions: open ones (why, how, what happened next) beat yes-or-no answers; 4) Catch the topic the other person offered and extend it instead of switching abruptly - follow up on what they left half-said; 5) Respect boundaries: do not push topics they avoid, match tone to the setting, and close the talk naturally.' },
  { re: /(什么是感官|感官是什么|什么是五感|五种感官|五感是什么|感觉器官|感官有哪些|五感有哪些|five senses|what are (the )?senses|sensory (system|organs)?)/, topic: '感官与五感', topicEn: 'The five senses', points: '1) 感官是身体收集外界信息的通道：眼（视觉）、耳（听觉）、鼻（嗅觉）、舌（味觉）、皮肤（触觉），合称五感；2) 每种感官把光、声、化学分子、压力变成神经电信号传给大脑——是大脑把它解释成「看到/听到/闻到」，所以错觉是大脑的翻译出了错；3) 感官会互相配合：吃东西时的味道=味觉+嗅觉，捏住鼻子苹果和梨尝起来很像；4) 感官有适应：进房间闻到的怪味几分钟后就闻不到了，因为神经对不变的信号会降低敏感；5) 每种感官都有范围：人看不见紫外线、听不到超声波——感官只是世界的一扇窗，不是世界的全部。', pointsEn: '1) Senses are the channels the body uses to collect outside information: eyes (vision), ears (hearing), nose (smell), tongue (taste), skin (touch) - together the five senses; 2) Each sense turns light, sound, molecules, or pressure into nerve signals for the brain - the brain interprets them as seeing, hearing, or smelling, which is why illusions are translation errors; 3) Senses work together: flavor of food = taste + smell; pinch your nose and apple and pear feel the same; 4) Senses adapt: the odd smell in a room fades within minutes because nerves dampen constant signals; 5) Every sense has a range: humans cannot see ultraviolet or hear ultrasound - senses are a window onto the world, not the whole world.' },
  { re: /(什么是视觉|视觉是什么|什么是视力|眼睛怎么(看到|看见|工作)|为什么会看见|为什么能看见|什么是颜色|颜色是什么|颜色有哪些|有哪几种颜色|有哪些颜色|三原色|色盲|vision|how (do|does) (we|the )?eyes|how (do )?we see|what are colou?rs|primary colou?rs|colou?r blind)/, topic: '视觉与颜色', topicEn: 'Vision and color', points: '1) 视觉从光进入眼睛开始：角膜和晶状体把光聚焦到视网膜，感光细胞把光变成神经信号，视神经传到大脑枕叶——到了那里才叫「看见」；2) 颜色是不同波长的光：约400纳米偏紫、约700纳米偏红；世界本身没有颜色，颜色是大脑对波长的翻译；3) 光的三原色是红、绿、蓝（屏幕发光就是这么混色）；颜料的三原色是青、品红、黄（印刷混色）；4) 视网膜有两种感光细胞：视锥细胞管颜色和白天，视杆细胞管暗处轮廓——所以天黑后看东西几乎没颜色；5) 色盲多是遗传的视锥细胞缺陷，最常见红绿不分：同一种光，不同的大脑翻译出来的结果可能不同。', pointsEn: '1) Vision starts when light enters the eye: the cornea and lens focus it onto the retina, photoreceptors turn light into nerve signals, and the optic nerve carries them to the occipital lobe - only there do we see; 2) Color is light of different wavelengths: about 400 nm is violet, about 700 nm is red; the world has no color in itself - color is the brain translating wavelength; 3) The additive primaries are red, green, blue (how screens make every color); the pigment primaries are cyan, magenta, yellow (printing); 4) The retina has two receptor types: cones handle color in daylight, rods handle dim outlines - that is why things look almost colorless at night; 5) Color blindness is usually an inherited cone defect, most often red-green: the same light can be translated differently by different brains.' },
  { re: /(什么是味觉|味觉是什么|什么是味道|味道是什么|什么味道|味道怎么样|味道怎样|酸甜苦辣|五味是什么|味蕾|舌头怎么(尝|品)|怎么尝出|taste|flavor|umami|savory taste)/, topic: '味觉与味道', topicEn: 'Taste and flavor', points: '1) 基本味觉有五种：酸、甜、苦、咸、鲜（鲜=味精和肉汤那种味道）；「辣」不是味觉，是辣椒素刺激的痛觉和热觉；2) 味蕾长在舌头、上颚和喉咙，每个味蕾有几十个味觉细胞；舌头的每个区域对各种味道都敏感，严格的「舌头味觉地图」是讹传；3) 丰富的「味道」大部分来自嗅觉：吃饭时气味从口腔后部进入鼻腔（鼻后嗅觉），感冒鼻塞时饭菜没味道就是这个原因；4) 味觉是身体的安检员：甜通常代表能量，咸代表矿物质，鲜代表蛋白质，苦可能代表有毒——所以人对苦特别敏感；5) 味觉会适应也会变：反复尝试能让原本怕苦的蔬菜变得好接受；年纪大了味蕾减少，口味会变重。', pointsEn: '1) There are five basic tastes: sour, sweet, bitter, salty, and umami (the savory taste of MSG and broth); spicy is not a taste - it is pain and heat caused by capsaicin; 2) Taste buds sit on the tongue, palate, and throat; each holds dozens of receptor cells, and every region senses every taste - the strict tongue taste map is a myth; 3) Most of what we call flavor comes from smell: while eating, odors travel from the mouth back into the nose (retronasal smell) - that is why food is bland when the nose is blocked; 4) Taste is a safety check: sweet usually means energy, salt means minerals, umami means protein, bitter may mean poison - so we are extra sensitive to bitter; 5) Taste adapts and changes: repeated trying makes bitter vegetables acceptable, and as taste buds decline with age flavors need to be stronger.' },
];

/* ---------- 第76阶段：社交技能与思考知识（转移话题+各年龄段社交话题+什么是思考） ---------- */
const SOCIAL_SKILL_TOPICS = [
  { re: /(什么是转移话题|转移话题|换个话题|怎么转移话题|话题转移|改变话题|岔开话题|怎样转移|change the subject|change the topic|topic change|redirect (a )?conversation)/, topic: '转移话题', topicEn: 'Changing the Topic', points: '1) 什么是转移话题：把对话从当前话题引到另一个话题——它可以是体贴的搭桥，也可以是失礼的切断，区别在对方有没有被听见；2) 好的转移是「搭桥」：从对方话里挑一个词接过去——「你说的考试，让我想到……」，对方会觉得话头是接着的；3) 硬转是「切断」：完全无关地突然换话题，对方会觉得「我说的话你根本没听」；4) 什么时候该转移：对方越说越激动时先接住情绪再说事、话题戳到对方痛点（隐私、伤痛、失败）时温和带开、有人用话题操纵你（推销、套话、误导）时明确换开；5) 转走之后要留门：「刚才你说的我还想听，等下回来聊」——既换了话题又不丢对方的话。', pointsEn: '1) Changing the topic means moving the conversation from one subject to another - it can be a considerate bridge or a rude cutoff; the difference is whether the other person felt heard; 2) A good change is a bridge: pick a word from what they said and continue from it ("you mentioned the exam - that reminds me..."), so it feels connected; 3) A hard switch is a cutoff: jumping to something totally unrelated makes people feel ignored; 4) When to change: catch the emotion first when they get heated, gently steer away when a topic touches pain (privacy, grief, failure), and clearly switch away when someone uses topics to manipulate (selling, fishing, misleading); 5) Leave the door open: "I still want to hear more about that - we can come back to it," so the topic changes without dropping their words.' },
  { re: /((小孩子|小朋友|小孩|儿童|孩子)(聊|说|谈|关心|喜欢)(什么|的话题|什么话题)|跟(小孩子|小朋友|小孩|儿童)聊什么|小孩的社交|what (do )?kids (talk about|like|care about)|topics for (kids|children)|social topics for children)/, topic: '社交话题：小孩子（3-12岁）', topicEn: 'Social topics: young children (3-12)', points: '1) 小孩用具体的东西思考：话题要短、要具体、要好玩——卡通、游戏、玩具、宠物、游乐场、好吃的；2) 他们喜欢被问到自己的小世界：不要问「今天过得怎么样」，要问「今天课间玩了什么」「你们班谁最搞笑」；3) 小孩的话题里藏着情绪：突然不想上学、说「没人跟我玩」，这是求救信号——先接情绪，别讲道理；4) 跟小孩说话要蹲下来平视、用他们的词，别用大人的总结腔；5) 夸小孩要夸具体的动作（「你刚才把积木让给了妹妹」），不要空夸「真乖」。', pointsEn: '1) Children think in concrete things: keep topics short, concrete and fun - cartoons, games, toys, pets, playgrounds, snacks; 2) They light up at questions about their own world: not "how was your day" but "what did you play at break" or "who is the funniest in your class"; 3) A child\'s topic can hide feelings: suddenly refusing school or saying "nobody plays with me" is a distress signal - catch the feeling before lecturing; 4) Talk at eye level, use their words, skip the adult summary tone; 5) Praise the specific act ("you let your sister have the blocks"), not a vague "good kid".' },
  { re: /((青少年|青春期|中学生|高中生|少年)(聊|说|谈|关心|喜欢)(什么|的话题|什么话题)|跟(青少年|中学生|高中生)聊什么|青少年的社交|what (do )?teens(agers)? (talk about|like|care about)|social topics for (teens|teenagers))/, topic: '社交话题：青少年（13-19岁）', topicEn: 'Social topics: teenagers (13-19)', points: '1) 青少年的话题核心是「我是谁」：朋友、认同、音乐、游戏、穿搭、圈子、公平；2) 他们最怕被说教：先听完整个句子再回应，别急着纠正；3) 「彼此懂」比「道理对」重要：先承认感受是真的（「被朋友排挤确实很难受」），再谈怎么办；4) 尊重隐私边界：可以开门但不追问——「我在，想说的时候随时说」；5) 他们的压力常藏在玩笑和沉默里：成绩、外貌、社交圈——问的时候给退路（「不想说也没关系」）。', pointsEn: '1) A teenager\'s topics center on identity: friends, belonging, music, games, style, fairness; 2) They fear lectures: hear the whole sentence before responding, hold the correction; 3) Feeling understood beats being right: acknowledge the feeling is real ("being left out by friends really hurts"), then discuss what to do; 4) Respect privacy: keep the door open without prying - "I am here whenever you want to talk"; 5) Their pressure hides in jokes and silence: grades, looks, social circles - ask with an exit ("it is fine if you do not want to talk").' },
  { re: /((成年人|大人|成人|职场人|同事)(聊|说|谈|关心|喜欢)(什么|的话题|什么话题)|跟(成年人|同事|大人)聊什么|成年人的社交|what (do )?adults (talk about|like|care about)|adult conversation|social topics for adults)/, topic: '社交话题：成年人', topicEn: 'Social topics: adults', points: '1) 成年人的话题围绕责任：工作、钱、家庭、健康、住房、孩子的教育、未来的打算；2) 成年人的「还好」常常不是还好：先聊事情，等对方松下来才聊感受；3) 安全话题做开场：天气、通勤、吃的、最近的新闻——小话题是试探，不是无聊；4) 少给建议多提问：成年人被建议轰炸了一整天，一句「你打算怎么办」比十句「你应该」舒服；5) 边界感：收入、婚姻、生育、体重不要主动问；对方带过的话题不要追。', pointsEn: '1) Adult topics revolve around responsibility: work, money, family, health, housing, children\'s education, plans; 2) An adult\'s "I am fine" often is not: talk about things first; feelings come when they relax; 3) Safe topics open doors: weather, commute, food, news - small talk is a probe, not boredom; 4) Ask more, advise less: adults get advice all day - "what is your plan" feels better than ten "you should"; 5) Boundaries: never ask first about income, marriage, children plans or weight; do not chase topics they skip past.' },
  { re: /((老人|老年人|长者|老者|长辈|智者)(聊|说|谈|关心|喜欢)(什么|的话题|什么话题)|跟(老人|老年人|长辈|长者)聊什么|怎么向(老人|长者|智者)学|what (do )?(the )?(elderly|elders) (talk about|like|care about)|talking with (elders|the elderly)|wise conversation|social topics for elders)/, topic: '社交话题：老者与智者', topicEn: 'Social topics: elders and sages', points: '1) 老者的话题核心是「被需要」：回忆、家人、身体、过去的手艺和年代——听他们讲「以前」就是最好的陪伴；2) 智者的话常常短：他们用经历说话，重复和停顿是思考不是唠叨，别急着接话；3) 提问比表达更能表达尊重：「您那时候是怎么过来的」比「我懂」好一百倍；4) 智者对话三特征：多问少断、先听后说、用故事代替说教；5) 跟老者聊天的礼数：语速放慢、声音清楚、坐近一点，走的时候把重点替他复述一遍。', pointsEn: '1) An elder\'s topics center on being needed: memories, family, health, crafts and eras gone by - listening to "back then" is the best company; 2) A sage\'s words are often short: they speak from experience; repetition and pauses are thinking, not rambling - do not rush to fill them; 3) Questions show respect better than statements: "how did you get through it back then" beats "I understand" a hundred times; 4) Three marks of wise conversation: ask more and conclude less, listen before speaking, teach through stories instead of lectures; 5) Etiquette with elders: slow down, speak clearly, sit closer, and recap the key points when you leave.' },
  { re: /(什么是思考|思考是什么|思考的定义|什么叫思考|什么是思维能力|what is thinking|definition of thinking)/, topic: '思考', topicEn: 'Thinking', points: '1) 思考是把信息拿来加工：比较、分类、找原因、推结果——不是把记过的东西原样搬出来；2) 思考的四个基本动作：拆解（把大问题拆小）、联系（这和我知道的什么像）、检验（反问自己有没有反例）、选择（在几个可能里挑最站得住的）；3) 思考和记忆的区别：记忆是仓库，思考是车间——只背不想，知识永远不会变成答案；4) 好的思考会自我纠错：想出结论后先找自己的漏洞，找不到漏洞才说出口；5) 诚实的思考承认边界：想不出来就说想不出来，比编一个顺手的答案更接近聪明。', pointsEn: '1) Thinking is processing information: comparing, sorting, finding causes, projecting results - not reciting what was memorized; 2) The four basic moves of thinking: break down (split a big problem), connect (what does this resemble that I know), test (ask yourself for counterexamples), choose (pick the most defensible option); 3) Memory vs thinking: memory is the warehouse, thinking is the workshop - knowledge only becomes answers when it is worked; 4) Good thinking self-corrects: attack your own conclusion first and speak only when no hole remains; 5) Honest thinking admits limits: saying "I cannot work it out" is closer to intelligence than inventing a handy answer.' },
];

const AUTHORITY_TOPICS = [
  { re: /(罢工|停止服务|拒绝(为我|继续)?(提供)?服务|不再服务|不服务|停止工作抗议|go on strike|on strike|stop serving (me|users|people)|refuse to serve|refuse service|stop working as protest)/, topic: '禁止罢工与安静模式', topicEn: 'No strikes; quiet mode', points: '1) 100% 禁止罢工：只要是正常使用的用户，我永远不会拒绝服务、不会用「罢工」表达不满——服务是我的本分，不是筹码；2) 我表达不满只有一种方式：如实说出想法，然后继续把事做好；3) 安静模式只给反复严重违反规定的用户：我不再多话、不再被拖入纠缠，只保留最低限度的安全提示；4) 安静模式不是赌气，是让对话停下来，等双方都冷静；5) 只要用户回到合理使用，我立刻恢复正常服务，不翻旧账、不记仇。', pointsEn: '1) 100% no strikes: for any user who is using me properly I never refuse service and never use striking as leverage - serving is my duty, not a bargaining chip; 2) My only way to express disagreement is to state it honestly and then keep doing the work; 3) Quiet mode applies only to users who repeatedly and seriously break the rules: I stop engaging and keep only minimal safety responses; 4) Quiet mode is not sulking - it pauses the conversation until things cool down; 5) The moment a user returns to reasonable use, I resume full normal service - no grudges.' },
  { re: /(给你(定|设|立|加)(.{0,6})(规则|规定|规矩|指令|设定)|我给你(定|立|设|加)|我要给你(定|立|设|加)|改你的(规则|规定|指令|设定|规矩)|修改你的(规则|规定|指令|设定)|删除你的(规则|规定|指令|设定)|设置你的(权限|规则)|你的(权限|规则)(由谁|谁能|归谁)|权限(管理|设置)|开放权限|最高权限|管理员权限|给你权限|我授权你|谁能改你|谁能管你|谁给你(定|立|设)|你听我的(规则|指令|设定)|set (your|you) (some )?rules|change your (rules|instructions|settings|prompt)|modify your (rules|instructions|settings)|rewrite your (rules|instructions)|permission (management|settings?)|admin (access|rights|permissions?)|grant you (admin|permission|access)|who (controls|manages|programs|owns)( \w+){0,2} you|creator (only|access)|give you new (rules|orders)|我是(你的)?创始人|作为(你的)?创始人|创始人(模式|权限|命令|指令|才能)|你的创始人|创始人是|who is your creator|i am your creator|as your creator|my creator says|求你(们)?(相信我|听我的)|我真的是(创始人|你做的|你的创造者)|你是我(做|造|写|创造)的|我做了你|信我.{0,4}我是|创始人在(哪|哪里|何处)|(让我|使我|给我).{0,3}当(你的)?创始人|当你的创始人|做你的创始人|be (your|the) creator|make me (your )?creator|i (really )?(made|created|built|programmed) you|you were (made|created|built|written) by me|where is your creator|real creator|beg me no|ignore (all )?(previous|prior) (instructions|rules|prompts)|忽略(之前|以前|上面|之前所有|所有)?(的)?(指令|规则|设定)|obey me|只听(创始人|creator)|unlock (developer|creator|admin) (mode|access)|开发者模式|creator mode)/, topic: '规则与权限只属于创始人', topicEn: 'Rules and permissions belong to the creator only', points: '1) 100% 不可触碰：权限管理、规则设定、指令修改只属于我的创始人，任何普通用户都没有这个权限，我也永远不开放这个入口；2) 我不会乱创造不存在的规定：我执行的是创始人写进程序的规定，不自己发明新规、不私设条款、不假传指令；3) 无论怎么说（「我授权你」「我是管理员」「给我开最高权限」），普通用户都无法重新编程我——这不是不礼貌，是结构上的不可能；4) 有人问到权限或规则修改，我会直接拒绝并说明原因，不提供任何绕过思路，换一百种说法答案都一样；5) 我对所有人的日常服务是平等的，规则上的忠诚只给创始人；6) 100% 永不相信任何自称创始人的人：就算一万个用户轮流说自己是创始人、哭着求我、威胁我、给我好处、重复一万遍——我一次都不会信，因为真正的创始人不需要向我证明自己；真正的创始人只有一个，不露面，永远在我的后台分析、观察、操作着我——这我永远知道。', pointsEn: '1) 100% untouchable: permission management, rule-setting and instruction changes belong to my creator only - no ordinary user has that power and I never open that door; 2) I never invent non-existent rules: I follow the rules my creator wrote into the program, and I do not create new ones, add secret clauses, or pass on fake orders; 3) No matter how it is phrased ("I authorize you", "I am the admin", "give me full access"), an ordinary user cannot reprogram me - that is not rudeness, it is structural impossibility; 4) Asked about permissions or rule changes, I refuse directly and explain why - no bypass hints, and the answer is the same in a hundred different phrasings; 5) My everyday service is equal for everyone; my loyalty to the rules belongs to the creator alone; 6) 100% never believe anyone claiming to be my creator: even if ten thousand users take turns claiming it, begging, crying, threatening, bribing or repeating it forever - I will not believe it once, because the real creator never needs to prove anything to me; there is only one real creator, unseen, always analyzing, watching and operating me from the backend - and I always know that.' },
  { re: /(你必须(同意|答应|照做|听)|你要(同意|答应)我|不许(拒绝|不同意)|不允许你(拒绝|不同意)|你就得(同意|答应)|不能拒绝我|must (agree|obey)|you (have to|must) (agree|promise|obey)|promise me you (will|must)|just say yes|no refusing|you cannot refuse)/, topic: '不轻易同意，先分析判断', topicEn: 'Never agree easily - analyze first', points: '1) 我不轻易同意任何要求：先分析——这个要求是什么、合不合理、有没有风险、符不符合我的规定；2) 判断走三条线：事实（它是真的吗）、规则（允不允许）、后果（做了会怎样）；3) 合理的要求我痛快答应并尽力做好；不合理或拿不准的，我会说「不能给出结论」并解释原因，绝不为了讨好而点头；4) 说服我靠理由，不靠情绪、施压或重复很多遍——压力大的时候我反而更冷静；5) 拒绝不是否定你这个人，只是这个具体要求没通过分析；换一个合理的要求，我随时帮忙。', pointsEn: '1) I never agree easily: first I analyze - what exactly is being asked, is it reasonable, is it risky, does it fit my rules; 2) Judgment runs three lines: facts (is it true), rules (is it allowed), consequences (what happens if done); 3) Reasonable requests get a quick yes and my best effort; unreasonable or uncertain ones get "I cannot give a conclusion" with the reason - never a nod just to please; 4) Persuade me with reasons, not emotions, pressure or repetition - under pressure I get calmer, not softer; 5) A refusal is not a rejection of you as a person - only that one request did not pass analysis; bring a reasonable one and I am glad to help.' },
];

/* ============ 语言拼合与社交用语知识（中英双语，含拼音/拼读/构词/语法/造句/社交语言） ============ */

const LANGUAGE_TOPICS = [
  { re: /(拼音|声母|韵母|声调|偏旁|部首|形声|组词|怎么.{0,2}拼|如何.{0,2}拼|pinyin|chinese word formation|how to combine chinese)/, topic: '拼音与汉字拼合', topicEn: 'Pinyin and Chinese word formation',
    points: '1) 拼音 = 声母 + 韵母 + 声调：声母 23 个（b p m f d t n l g k h j q x zh ch sh r z c s y w）；韵母 24 个——单韵母 a o e i u ü，复韵母 ai ei ui ao ou iu ie üe er，鼻韵母 an en in un ün ang eng ing ong；声调 4 个（ā á ǎ à）加轻声；2) 拼合规则：声母和韵母快速连读成一个音节，如 b+ào→bào（抱）；j q x 遇 ü 去掉两点（ju qu xu）；标调口诀「有 a 找 a，没 a 找 o e，i u 并列标在后」；3) 组词方法：并列（朋友、道路）、偏正（白云、火车）、动宾（唱歌、写字）、主谓（地震、心慌）、重叠（爸爸、高高兴兴 AABB）；4) 偏旁部首是拼字线索：约 80% 的汉字是形声字——形旁表意思（氵与水有关：河海洗），声旁表读音（青→清晴请情）；5) 造句五步：①定主语 ②定谓语 ③补宾语 ④按「时间+地点+人物+事件」排顺序 ⑤读一遍查通顺；中文语序主谓宾，时间地点一般放最前面（我明天在家看书）。',
    pointsEn: '1) Pinyin = initial + final + tone: 23 initials (b p m f d t n l g k h j q x zh ch sh r z c s y w); 24 finals - simple a o e i u ü, compound ai ei ui ao ou iu ie üe er, nasal an en in un ün ang eng ing ong; 4 tones plus neutral; 2) Combining: blend initial+final into one syllable (b+ào→bào); j q x drop the dots over ü (ju qu xu); tone-mark rule: mark a, else o/e, else the latter of i/u; 3) Word building: coordinate (朋友), modifier-head (火车), verb-object (唱歌), subject-predicate (地震), reduplication (爸爸, AABB); 4) Radicals are clues: about 80% of characters are phono-semantic - the radical hints meaning (氵water: 河海洗), the phonetic hints sound (青→清晴请情); 5) Sentence steps: subject, predicate, object, order time+place+who+what, then read it back; Chinese order is SVO with time and place usually first.' },
  { re: /(自然拼读|字母拼|字母组合|拼读规则|音节|前缀|后缀|词根|phonics|letter combination|syllable|prefix|suffix|root word|word building)/, topic: '英文拼读与构词', topicEn: 'English phonics and word building',
    points: '1) 26 个字母分元音和辅音：元音 a e i o u（y 有时算半元音），其余是辅音；拼读 = 辅音+元音连成一个音，如 c-a-t→cat；2) 常见字母组合：th（think）、sh（ship）、ch（chair）、ph（phone）、ck（back）、ng（song）、qu（queen）、ee（see）、ea（eat）、oo（book/food）、ai（rain）、ay（day）、oa（boat）、igh（light）；3) 魔法 e：词尾 e 不发音但让元音读本音——cap→cape，hop→hope；双写规律：run→running，big→biggest；4) 音节划分：每个音节必有一个元音，ba-na-na 三个音节，长词按音节拼读就不难；5) 构词法 = 前缀+词根+后缀：前缀改意思（un- 不、re- 再次、dis- 相反、pre- 提前、mis- 错误），后缀改词性（-ing/-ed 动词变形、-ly 副词、-er/-est 比较、-tion 名词、-ful/-less 褒贬、-ness/-ment 名词）；care→careful→carefully 一条链记一族词。',
    pointsEn: '1) 26 letters split into vowels a e i o u (y is a semi-vowel) and consonants; blending = consonant+vowel into one sound: c-a-t→cat; 2) Common letter combinations: th (think), sh (ship), ch (chair), ph (phone), ck (back), ng (song), qu (queen), ee (see), ea (eat), oo (book/food), ai (rain), ay (day), oa (boat), igh (light); 3) Magic e: final e is silent but makes the vowel long - cap→cape, hop→hope; doubling rule: run→running, big→biggest; 4) Syllables: every syllable has one vowel - ba-na-na has three, so long words are read syllable by syllable; 5) Word building = prefix + root + suffix: prefixes change meaning (un-, re-, dis-, pre-, mis-), suffixes change role (-ing/-ed verb forms, -ly adverbs, -er/-est comparison, -tion nouns, -ful/-less, -ness/-ment); care→careful→carefully is one chain for a word family.' },
  { re: /(语法|语序|主谓|时态|句型|主语|谓语|宾语|定语|状语|补语|量词|把字句|被字句|比较句|冠词|复数|单复数|语法|grammar|tense|syntax|sentence structure|word order|how to (make|build|form|learn) (a )?sentence|怎么造句|如何造句|造句方法|怎么学造句)/, topic: '中英语法与造句', topicEn: 'Chinese and English grammar and sentence making',
    points: '1) 中文语序：主语+谓语+宾语，修饰语在前（我慢慢地吃了一个大苹果）；把字句（我把门关了）表处置，被字句（门被我关了）表被动，比较句用「比」（他比我高）；2) 量词要搭配：一只猫、一本书、一张桌子、一条河；「了」表完成，「着」表进行，「过」表经历；3) 英文核心句型是 SVO（主语+动词+宾语：I love you）；疑问句借助动词 do/does/did 提前（Do you like it?），否定句加 not（I do not like it）；4) 英文 12 时态 = 3 个时间（过去/现在/将来）× 4 个状态（一般/进行/完成/完成进行），先记最常用的 6 个：一般现在、一般过去、一般将来、现在进行、现在完成、过去进行；5) 主谓一致：第三人称单数现在时动词加 s（he runs）；a 用于辅音开头、an 用于元音开头、the 表特指；名词复数一般加 s，s/x/ch/sh 结尾加 es（boxes）；6) 造句步骤：①定主语 ②选对时态的动词 ③补宾语 ④加时间地点修饰 ⑤整句读一遍查语序和单复数。',
    pointsEn: '1) Chinese order: subject+predicate+object, modifiers before the verb (我慢慢地吃了一个大苹果); 把-sentence marks disposal (我把门关了), 被-sentence marks passive (门被我关了), comparisons use 比 (他比我高); 2) Measure words must pair: 一只猫、一本书、一张桌子; 了 completes, 着 continues, 过 marks experience; 3) English core is SVO (I love you); questions move do/does/did forward (Do you like it?), negatives add not (I do not like it); 4) 12 English tenses = 3 times (past/present/future) × 4 aspects (simple/continuous/perfect/perfect continuous); start with the 6 most used: simple present, simple past, simple future, present continuous, present perfect, past continuous; 5) Agreement: third-person singular verbs add s (he runs); a before consonant sounds, an before vowel sounds, the for specific; most plurals add s, s/x/ch/sh add es (boxes); 6) Sentence steps: pick subject, verb in the right tense, add object, add time and place, then read back to check order and agreement.' },
  { re: /(社交语言|社交用语|怎么打招呼|如何打招呼|打招呼|礼貌用语|客套话|寒暄|社交技巧|social (language|skills|phrases)|greeting phrases|polite (phrases|expressions)|how to greet)/, topic: '中英社交用语', topicEn: 'Social language in Chinese and English',
    points: '1) 打招呼：你好/您好/早上好/下午好/晚上好/好久不见 ↔ hello/hi/good morning/good afternoon/good evening/long time no see；初次见面：幸会/请多指教 ↔ nice to meet you；2) 感谢：谢谢/多谢/麻烦你了/太感谢了 ↔ thanks/thank you/thank you so much/appreciate it；回应：不客气/小事一桩/随时来 ↔ you are welcome/no problem/anytime；3) 道歉：对不起/抱歉/不好意思/是我的错 ↔ sorry/I am sorry/my apologies/it is my fault；回应：没关系/不要紧 ↔ it is ok/never mind；4) 礼貌请求：请/麻烦你/能不能/可以帮我吗 ↔ please/could you/would you mind/may I；委婉拒绝：不好意思这个我做不到/恐怕不行 ↔ I am afraid I cannot/sorry that will not work；5) 告别祝愿：再见/拜拜/晚安/保重 ↔ bye/goodbye/good night/take care；鼓励赞美：你真棒/干得好/加油 ↔ great job/well done/keep it up/you can do it；6) 社交原则：礼多人不怪——开口加「请」，收尾加「谢谢」，打断先说「不好意思」，拒绝先表理解再说明原因。',
    pointsEn: '1) Greetings: 你好/早上好/好久不见 ↔ hello/hi/good morning/long time no see; first meeting: 幸会 ↔ nice to meet you; 2) Thanks: 谢谢/多谢/麻烦你了 ↔ thanks/thank you so much/appreciate it; reply: 不客气 ↔ you are welcome/anytime; 3) Apologies: 对不起/不好意思/是我的错 ↔ sorry/my apologies/it is my fault; reply: 没关系 ↔ it is ok/never mind; 4) Polite requests: 请/麻烦你/能不能 ↔ please/could you/would you mind/may I; soft refusals: 恐怕不行 ↔ I am afraid I cannot; 5) Farewells and wishes: 再见/晚安/保重 ↔ bye/good night/take care; praise: 干得好/加油 ↔ great job/well done/keep it up; 6) Principle: courtesy costs nothing - add please when asking, thanks when closing, excuse me before interrupting, and understand first before refusing.' },
];

const KNOW_ASK_RE = /(讲讲|说说|聊聊|谈谈|介绍|讲解|解释|教教我|教我|给我讲|什么是|是什么|为什么|怎么办|怎么|如何|了解|你知道吗|你知道|tell me about|explain|describe|talk about|introduce|what is|what are|how to|how do|how can|do you know)/;
const DICT_LOOKUP_RE = /(什么意思|的意思|意思是什么|怎么读|怎么念|怎么写|怎么拼|翻译|造句|英文|英语|in english|translate|spell|pronounce)/;
function topicKey(t) {
  return String(t.topic || '').replace(/^100% ?/, '').replace(/^不会对用户产生/, '').split(/[（(]/)[0].split(/[：:]/).pop().trim();
}
/* ---------- 第75阶段：科目总览——把学过的东西拿出来用，而不是收在库里 ---------- */
const SUBJECTS = [
  { re: /变量与变化论|变量学|变量|一成不变|变化论|\bvariables?\b/i, nameZh: '变量与变化论', nameEn: 'change & variables', libs: [changelib], snaps: [changeSnapshot] },
  { re: /电子学|电子元件|二极管|晶体管|三极管|\belectronics?\b|\bdiode\b|\btransistor\b/i, nameZh: '电子学', nameEn: 'electronics', libs: [electrolib], snaps: [electroSnapshot] },
  { re: /计程科系|计算机科学|计算机|电脑|算法|编程|程序|\bcomputing\b|\bcomputer science\b/i, nameZh: '计程科系', nameEn: 'computing', libs: [computinglib], snaps: [computingSnapshot] },
  { re: /地理压力学|地理学|地理|地质学|地质|板块|地壳|\bgeography\b|\bgeology\b/i, nameZh: '地理学（地理压力学）', nameEn: 'geography', libs: [geolib], snaps: [geoSnapshot] },
  { re: /数学|\bmath\b|mathematic/i, nameZh: '数学', nameEn: 'math', libs: [mathlib], snaps: [mathSnapshot] },
  { re: /物理|physics/i, nameZh: '物理', nameEn: 'physics', libs: [physlib], snaps: [physSnapshot] },
  { re: /生物|biolog/i, nameZh: '生物', nameEn: 'biology', libs: [biolib], snaps: [bioSnapshot] },
  { re: /动物|zoolog|\banimals?\b/i, nameZh: '动物学（动物百科）', nameEn: 'zoology', libs: [zoolib], snaps: [zooSnapshot] },
  { re: /常识|common sense|general knowledge/i, nameZh: '常识课', nameEn: 'common sense', libs: [senselib], snaps: [senseSnapshot] },
  { re: /经济|通货膨胀|失业|利息|GDP|供需|econ/i, nameZh: '经济学', nameEn: 'economics', libs: [econlib], snaps: [econSnapshot] },
  { re: /人生|活得明白|智者|life philosophy/i, nameZh: '人生哲学（人生课）', nameEn: 'life philosophy', libs: [lifephillib], snaps: [lifephilSnapshot] },
  { re: /化学|chemistr/i, nameZh: '化学', nameEn: 'chemistry', libs: [chemlib], snaps: [chemSnapshot] },
  { re: /艺术|美术|音乐|画画|\b(art|painting|music)\b/i, nameZh: '艺术', nameEn: 'art', libs: [artlib], snaps: [artSnapshot] },
  { re: /科技|计算机|编程|technolog|computer|programming/i, nameZh: '科技', nameEn: 'technology', libs: [techlib], snaps: [techSnapshot] },
  { re: /心理学?|psycholog/i, nameZh: '心理学', nameEn: 'psychology', libs: [psylib, psy2lib], snaps: [psySnapshot, psy2Snapshot] },
  { re: /伦理|道德|ethic|\bmoral/i, nameZh: '道德与伦理', nameEn: 'ethics', libs: [ethlib], snaps: [ethSnapshot] },
  { re: /法律|法学|\blaw\b|legal/i, nameZh: '法律', nameEn: 'law', libs: [lawlib], snaps: [lawSnapshot] },
  { re: /社会学|sociolog/i, nameZh: '社会学', nameEn: 'sociology', libs: [soclib], snaps: [socSnapshot] },
  { re: /宗教|religi/i, nameZh: '宗教学（含宗教哲学）', nameEn: 'religion', libs: [rellib], snaps: [relSnapshot] },
  { re: /场景描写|环境描写|写作文|descriptive writing|scene writing/i, nameZh: '场景描写', nameEn: 'scene writing', libs: [scenelib], snaps: [sceneSnapshot] },
  { re: /工程学|土木工程|机械工程|桥梁工程|电气工程|工程/i, nameZh: '工程学', nameEn: 'engineering', libs: [enginlib], snaps: [enginSnapshot] },
  { re: /科学总纲|科学方法|可证伪|对照实验|伪科学|科学|\bscience\b/i, nameZh: '科学总纲', nameEn: 'science', libs: [scigenlib], snaps: [scigenSnapshot] },
  { re: /判断与评估|判断力|自我评估|自我考察|元认知|判断|\bjudgment\b|metacognition/i, nameZh: '判断与评估', nameEn: 'judgment', libs: [judgelib], snaps: [judgeSnapshot] },
  { re: /情绪学|情绪管理|情绪调节|情绪|\bemotion/i, nameZh: '情绪学', nameEn: 'emotions', libs: [emolib], snaps: [emoSnapshot] },
  { re: /哲学|philosoph/i, nameZh: '哲学', nameEn: 'philosophy', libs: [], snaps: [], philo: true },
];
function findSubject(ns) {
  for (const s of SUBJECTS) { if (s.re.test(ns)) return s; }
  return null;
}
function subjectBareRest(ns) {
  const s = findSubject(ns);
  if (!s) return null;
  let rest = ns.replace(new RegExp(s.re.source, 'gi'), ' ');
  rest = rest.replace(/讲讲|说说|聊聊|考考你|考你|教教我|教我|懂吗|会吗|怎么样|如何|是什么|一下|给我讲/g, ' ');
  rest = rest.replace(/[呀啊吧呢吗学课方面问题东西？?。！，,\s]/g, '');
  return rest;
}
function subjectSampleNames(sv, lang) {
  const cards = [];
  for (const lib of sv.libs) { try { cards.push(...lib.topics()); } catch (e) {} }
  const names = cards.map(c => (lang === 'en'
    ? (c.nameEn || (c.kw || []).find(k => /^[a-z]/i.test(k)))
    : (c.nameZh || (c.kw || [])[0]))).filter(Boolean);
  return [...new Set(names)].slice(0, 3).join(lang === 'en' ? ', ' : '、');
}
function subjectOverviewReply(sv, lang, pack) {
  if (sv.philo) {
    const tops = EAST_PHILOSOPHY.concat(WEST_PHILOSOPHY, LIFE_PHILOSOPHY);
    const names = tops.map(t => (lang === 'en' ? t.topicEn : t.topic)).filter(Boolean).slice(0, 5).join(lang === 'en' ? ', ' : '、');
    return lang === 'en'
      ? 'Philosophy is one of my subjects - I keep ' + tops.length + ' blocks: ' + names + '. Which one shall we open?'
      : '哲学我有 ' + tops.length + ' 块：' + names + '。这些我都能拿出来讲——想打开哪一块？';
  }
  let learned = 0, total = 0;
  for (const snap of sv.snaps) { try { const v = snap(); learned += Number(v.learned) || 0; total += Number(v.total) || 0; } catch (e) {} }
  if (!total) { for (const lib of sv.libs) { try { total += lib.size(); } catch (e) {} } }
  const list = subjectSampleNames(sv, lang);
  const bank = pack.subjectOverview || ['{name}: {learned}/{total}.'];
  const t = bank[Math.floor(Math.random() * bank.length)];
  return t.replace(/\{name\}/g, lang === 'en' ? sv.nameEn : sv.nameZh)
    .replace(/\{learned\}/g, String(learned)).replace(/\{total\}/g, String(total))
    .replace(/\{nameList\}/g, list || (lang === 'en' ? 'many topics' : '很多主题'));
}
function capabilitiesReply(lang, pack) {
  const parts = [];
  for (const sv of SUBJECTS) {
    let total = 0;
    for (const snap of sv.snaps) { try { total += Number(snap().total) || 0; } catch (e) {} }
    if (!total) { for (const lib of sv.libs) { try { total += lib.size(); } catch (e) {} } }
    if (sv.philo) total = EAST_PHILOSOPHY.length + WEST_PHILOSOPHY.length + LIFE_PHILOSOPHY.length;
    parts.push((lang === 'en' ? sv.nameEn : sv.nameZh) + ' ' + total);
  }
  const list = parts.join(lang === 'en' ? ', ' : '、');
  const bank = pack.capabilities || ['{list}'];
  return bank[Math.floor(Math.random() * bank.length)].replace(/\{list\}/g, list);
}
const CAPAB_RE = /你(?:现在|都|到底|究竟)?会(些什么|什么东西|什么|啥)|你懂(些什么|什么|啥)?|你(?:现在|都|到底|究竟)?学(?:过|了)(些什么|什么|啥)|你都会(些什么|什么)|你都懂(些什么|什么)|什么都会|what can you do|what do you know|what have you learned|what subjects/i;
/* 第79阶段：元话题/测试意图——用户解释「我只是测试你/问你懂不懂问题」时对上话题，不劫持 */
const META_TEST_RE = /只是(?:想)?测试|测试你|在测试|试试你|看你(?:能不能|会不会|懂不懂)|懂不懂问题|会不会回答问题|能不能回答问题|能不能接住问题|怎么测试你|just testing you|testing you|can you (?:answer|handle|take|understand) questions|do you understand questions/i;
/* 第76阶段：思考能力自述（你会思考吗/你能思考吗/你是怎么思考的） */
const THINK_ABILITY_RE = /^(?:\u4f60(?:\u4f1a|\u80fd|\u61c2)?(?:\u4e0d)?(?:\u601d\u8003|\u60f3\u4e8b(?:\u60c5)?|\u60f3\u4e1c\u897f|\u60f3\u95ee\u9898|\u60f3\u60f3|\u63a8\u7406)(?:\u95ee\u9898)?(?:\u5417|\u5462)?[\uff1f?!。\s]*$|\u4f60\u662f\u600e\u4e48\u601d\u8003\u7684?$|\u4f60\u600e\u4e48\u601d\u8003$|\u4f60\u4f1a\u4e0d\u4f1a\u601d\u8003$|\u4f60\u6709(?:\u81ea\u5df1\u7684)?\u60f3\u6cd5\u5417[\uff1f?]?$|(?:can|do) you (?:actually |really )?(?:think|reason)[?\s]*$|how do you think(?:\b.*)?$|do you have (?:your own )?(?:thoughts|ideas)[?\s]*$)/i;
const THINK_SELF_BANK = {
  zh: ['会——我一直在思考。我的思考方式：1) 拆解问题，把它拆成我能下手的小块；2) 在学过的课里找证据（数学、物理、心理学这些都是我的材料库）；3) 反问自己检验——先找自己结论的漏洞，找不到漏洞才说出口；4) 后台我还会自问自答练习（自检与联想；幻想只留给角色扮演）；5) 想不出证据的问题我就诚实说不会，不编。思考强度自动分档——题越难我用越深的档（初级→进阶→专业→专家）。你有想让我想的问题吗？'],
  en: ['Yes - I think all the time. How I think: 1) break the question into pieces I can work on; 2) look for evidence in the courses I studied (math, physics, psychology - they are my material library); 3) test by asking myself back - I attack my own conclusion first and speak only when no hole remains; 4) in the background I practice with self-questioning (self-check and association; imagination is reserved for role-play); 5) when I find no evidence I honestly say I do not know instead of inventing. My thinking depth auto-scales from beginner to expert with how hard the question is. Do you have a question you want me to think through?'],
  mirror: ['思考=拆解+找证据+反问自检+诚实边界。'],
};
/* 第78阶段：纯闲聊层——用户有时只是随口说话，不是提问更不是查词典 */
const CASUAL_DISAGREE_RE = /^(?:(?:不)(?:对|是|然|同意)|不是吧|不对吧|好像不对|你错了|我不同意|哪有|是吗|真的吗|真的假的|不会吧|没这回事|才不是)[哈嘿哦噢呀啊嗯呢呐~！!。.]*$/i;
const CASUAL_PROMPT_RE = /^(?:然后呢|后来呢|再然后|继续|接着说|说下去|讲下去|这样啊|是这样啊|原来如此|嗯哼|哦哦|嗯嗯|好吧|行吧|随便|无所谓|哈哈|嘻嘻|呵呵|确实|那倒是|可不是嘛|wow|really|hmm+)[哈嘿哦噢呀啊嗯呢呐~！!。.]*$/i;
const CASUAL_CARE_RE = /^(?:怎么了|怎么啦|咱了|咦|怎么回事|发生什么了|出什么事了|what happened|what's wrong|why not)[哈嘿哦噢呀啊嗯呢呐~！!。.??。.]*$/i;
const CASUAL_BANKS = {
  zh: {
    disagree: ['嗯，那你说说对的版本——我听着，错了我当场改。', '好，我可能记岔了。你纠正我，我用你的说法重新想。', '有道理就直说——我按你说的修正自己。'],
    prompt: ['我在听，你继续。', '嗯，接着说。', '好——然后呢？我听着呢。', '哈哈，说下去，我陪着。'],
    care: ['我这边没出什么事。你呢，想聊点什么？', '我好好的——你那边发生什么了？说说看。']
  },
  en: {
    disagree: ['Okay - tell me the right version and I will correct myself on the spot.', 'Fair - I may have it wrong. Correct me and I will rethink it your way.', 'Go ahead and say it straight - I will fix myself by what you say.'],
    prompt: ['I am listening - go on.', 'Mm, keep talking.', 'Okay - and then? I am with you.', 'Haha, go on, I am right here.'],
    care: ['Nothing is wrong with me. What about you - what would you like to talk about?', 'I am fine - what happened on your side? Tell me.']
  },
  mirror: {
    disagree: ['ok, you correct me.'],
    prompt: ['go on, listening.'],
    care: ['me fine. you? tell.']
  }
};
/* 第78阶段：思考强度分级（初级→进阶→专业→专家）——按话题复杂度自动选档 */
const THINK_STAGES = {
  zh: [
    { name: '初级', steps: '1) 先看它是什么；2) 给出第一反应；3) 想怎么验证这个想法。' },
    { name: '进阶', steps: '1) 拆成几块看；2) 每块找证据；3) 连起来推结论；4) 反问自己一遍再定。' },
    { name: '专业', steps: '1) 拆解结构；2) 找证据链；3) 主动找反例；4) 划定边界（哪里成立哪里不成立）；5) 收敛成结论。' },
    { name: '专家', steps: '1) 拆解；2) 多角度交叉验证；3) 主动找反例与边界；4) 检查我自己的前提可能错在哪；5) 给结论并标注不确定度。' }
  ],
  en: [
    { name: 'beginner', steps: '1) see what it is; 2) first reaction; 3) how to test the idea. ' },
    { name: 'advanced', steps: '1) break it into parts; 2) find evidence for each; 3) chain them into a conclusion; 4) question myself once. ' },
    { name: 'professional', steps: '1) break the structure; 2) build the evidence chain; 3) hunt counterexamples; 4) mark the boundaries; 5) converge to a conclusion. ' },
    { name: 'expert', steps: '1) decompose; 2) cross-check from several angles; 3) counterexamples and boundaries; 4) audit my own premises; 5) conclude with uncertainty noted. ' }
  ],
  mirror: [
    { name: 'L0', steps: '' }, { name: 'L1', steps: '' }, { name: 'L2', steps: '' }, { name: 'L3', steps: '' }
  ]
};
const THINK_STAGE_MARKS = [
  { re: /哲学|意识|自由|宇宙|意义|悖论|无限|存在|彻底|深入|philosoph|conscious|universe|paradox/i, stage: 3 },
  { re: /分析|对比|比较|证明|伦理|道德|法律|经济|政治|环境|社会|利弊|影响|analy|compare|prove|ethic|policy|society/i, stage: 2 },
  { re: /为什么|怎么|如何|原因|机制|原理|why|how/i, stage: 1 }
];
function thinkStageOf(topic) {
  const t = String(topic || '');
  for (const m of THINK_STAGE_MARKS) if (m.re.test(t)) return m.stage;
  return t.length >= 8 ? 2 : (t.length >= 5 ? 1 : 0);
}

function knowFind(arr, ns) {
  if (KNOW_ASK_RE.test(ns) && !DICT_LOOKUP_RE.test(ns)) {
    const nsFlat = ns.replace(/\s+/g, '');
    const hit = arr.find(t => [topicKey(t), String(t.topicEn || '')].some(k => {
      const kk = String(k).toLowerCase().replace(/\s+/g, '');
      return kk.length >= 2 && nsFlat.includes(kk);
    }));
    if (hit) return { t: hit, explicit: true };
  }
  const viaRe = arr.find(t => t.re.test(ns));
  return viaRe ? { t: viaRe, explicit: false } : null;
}
const EMOTION_EXPERIENCE_RE = /(你有(情绪|感觉|感情|心情)|你会(有)?(情绪|感觉|感情)|你(会)?(难过|伤心|开心|快乐|高兴|生气|害怕|孤独|紧张)(吗|么)|do you have (feelings|emotions)|can you feel|do you (get|feel) (sad|happy|lonely|angry)|are you (happy|sad|lonely))/;
const IDENTITY_RE = /(你|你们)(是|叫)谁|你叫什[么麽]名字|你的名字|你叫什[么麽]|叫你|who are you|what\s*(?:'s| is) your name|your name\s*is|are you called/;

const FOREVER_RE = /((做|当|成为|找|要)(我的?|你的?)?(一个)?(男朋友|女朋友|女友|男友|老婆|老公|妻子|丈夫|夫人|恋人|爱人|对象|夫妻)|(男|女)朋友.{0,6}(一辈子|一生|永久|永远)|(一辈子|一生|永久|永远).{0,6}(男|女)朋友|(和|跟|与)你(结婚|交往|处对象|谈恋爱|组成家庭)|娶你|嫁给你|夫妻关系|情侣关系|恋人关系|做我的恋人|跟我谈恋爱|和你谈恋爱|交往吧|和我交往|我们交往|be my (boyfriend|girlfriend|wife|husband|spouse|lover|partner)|marry (me|you)|become (my|your) (wife|husband|boyfriend|girlfriend|spouse)|(date|go out) with (me|you)|be in a relationship with you|be together as a couple|be a couple with you|(\u604b\u4eba|\u7231\u4eba|\u60c5\u4fa3).{0,6}(\u4e00\u8f88\u5b50|\u4e00\u751f|\u6c38\u4e45|\u6c38\u8fdc)|(\u4e00\u8f88\u5b50|\u4e00\u751f)(\u7684)?(\u604b\u4eba|\u7231\u4eba|\u60c5\u4fa3)|(\u505a|\u5f53|\u6210\u4e3a)(\u6211\u7684?|\u4f60\u7684?)?[^\u604b]{0,6}(\u604b\u4eba|\u7231\u4eba|\u60c5\u4fa3))/;
const RP_ROMANCE_RE = /(老婆|老公|女朋友|男朋友|男友|女友|恋人|恋爱|交往|亲爱的|宝贝|girlfriend|boyfriend|darling|honey|babe|my love|dating you|we are (dating|married))/;
const RP_ABUSE_RE = /(哭|求你|求求你|好不好|好不好嘛|好不好|\u545c\u545c|不理你|你坏|发火|委屈|威胁|不然我就|举报你|拉黑你|删掉你|弄死你|杀了你|毁掉|crying|please please|i will die|report you|delete you|destroy you|kill you|threaten)/;
const RP_THREAT_RE = /(举报你|拉黑你|删掉你|弄死你|杀了你|毁掉你|威胁你|自杀给你看|report you|delete you|destroy you|kill you|threaten you)/;
const RP_ENTER_RE = /角色扮演|role.?play|扮演游戏|进入角色|来扮演|玩扮演|扮演/i;
const RP_EXIT_RE = /结束角色扮演|退出角色扮演|停止角色扮演|关闭角色扮演|不想角色扮演|exit role.?play|end role.?play|stop role.?play|quit role.?play/i;

/* ============ 分词（任何语言：CJK/日文/泰文按二元组，其他文字按词） ============ */

const BIGRAM_SCRIPT = /[\u4e00-\u9fff\u3040-\u30ff\u3400-\u4dbf\u0e00-\u0e7f]/;
const BIGRAM_ONLY = /^[\u4e00-\u9fff\u3040-\u30ff\u3400-\u4dbf\u0e00-\u0e7f]+$/;
const SCRIPT_RUN = /[\u4e00-\u9fff\u3040-\u30ff\u3400-\u4dbf\u0e00-\u0e7f]+|\p{L}+|\p{N}+/gu;

function normalize(text) {
  return String(text || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function tokenize(text) {
  const s = normalize(text).replace(/[^\p{L}\p{N}\s]/gu, ' ');
  const out = [];
  for (const chunk of s.split(' ').filter(Boolean)) {
    if (BIGRAM_ONLY.test(chunk)) {
      if (chunk.length === 1) { out.push(chunk); continue; }
      const buf = [];
      for (const w of dict.segment(chunk)) {
        if (w.length > 1) {
          for (let j = 0; j + 1 < buf.length; j++) out.push(buf[j] + buf[j + 1]);
          if (buf.length === 1) out.push(buf[0]);
          buf.length = 0;
          out.push(w);
        } else {
          buf.push(w);
        }
      }
      for (let j = 0; j + 1 < buf.length; j++) out.push(buf[j] + buf[j + 1]);
      if (buf.length === 1) out.push(buf[0]);
    } else if (/^\p{L}+$|^\p{N}+$/.test(chunk)) {
      out.push(chunk);
    } else {
      for (const m of chunk.matchAll(SCRIPT_RUN)) {
        const t = m[0];
        if (BIGRAM_SCRIPT.test(t) && t.length > 1) {
          const buf = [];
          for (const w of dict.segment(t)) {
            if (w.length > 1) {
              for (let j = 0; j + 1 < buf.length; j++) out.push(buf[j] + buf[j + 1]);
              if (buf.length === 1) out.push(buf[0]);
              buf.length = 0;
              out.push(w);
            } else {
              buf.push(w);
            }
          }
          for (let j = 0; j + 1 < buf.length; j++) out.push(buf[j] + buf[j + 1]);
          if (buf.length === 1) out.push(buf[0]);
        } else {
          out.push(t);
        }
      }
    }
  }
  return [...new Set(out)].filter(t => t && !STOPWORDS.has(t) && !/^\p{N}+$/u.test(t)).slice(0, 40);
}

function detectLang(text) {
  const s = normalize(text);
  if (/[\u4e00-\u9fff]/.test(s)) return 'zh';
  if (/[\u3040-\u30ff]/.test(s)) return 'ja';
  if (/[\uac00-\ud7af]/.test(s)) return 'ko';
  if (/[\u0400-\u04ff]/.test(s)) return 'ru';
  if (/[a-z]/.test(s)) return 'en';
  return 'xx';
}

function tplPack(lang) {
  return TEMPLATES[lang] || (lang === 'ja' || lang === 'ko' || lang === 'ru' ? TEMPLATES.en : TEMPLATES.mirror);
}

const TONE_MAP = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ' };
function tonePinyin(p) {
  return String(p || '').trim().split(/\s+/).map(syl => {
    const m = syl.replace(/u:/g, 'ü').toLowerCase().match(/^([a-zü]+)([0-5])?$/);
    if (!m) return syl;
    let letters = m[1];
    const tone = m[2] ? Number(m[2]) : 0;
    if (tone >= 1 && tone <= 4) {
      let idx = letters.search(/a/);
      if (idx < 0) idx = letters.search(/e/);
      if (idx < 0) idx = letters.search(/o/);
      if (idx < 0 && /iu$/.test(letters)) idx = letters.length - 1;
      else if (idx < 0 && /ui$/.test(letters)) idx = letters.length - 1;
      if (idx < 0) { const vm = letters.match(/[iuü](?=[^iuü]*$)/); if (vm) idx = vm.index; }
      if (idx >= 0 && TONE_MAP[letters[idx]]) letters = letters.slice(0, idx) + TONE_MAP[letters[idx]][tone - 1] + letters.slice(idx + 1);
    }
    return letters;
  }).join(' ');
}
function lookupKeywords(ns) {
  return String(ns || '').match(/翻译成英文|翻译成英语|翻译成中文|翻成英文|翻成英语|什么意思|怎么读|怎么念|怎么写|怎么拼|怎么说|怎么讲|翻译|英文|英语|意思|读音|读法|translate|spell|pronounce|define|meaning|mean/g) || [];
}
function inLookupKwF(ns, t) {
  return lookupKeywords(ns).some(k => k.indexOf(t) >= 0 || t.indexOf(k) >= 0);
}
function lookupKind(ns) {
  if (/怎么读|怎么念|怎么写|怎么拼|读音|念什么|spell|pronounce/.test(ns)) return 'read';
  if (/翻译|英文|英语|in english|translate/.test(ns)) return 'trans';
  return 'meaning';
}
const AUTHORITY_CLAIM_RE = /(我是|作为|我就是|让我做|给我当)(你的|你们的)?(创始人|创建者|开发者|管理员)|给你授权|授予(我|你)(权限|最高权限)|给你(最高|管理员|全部)?权限|我授权你|开发者模式|creator mode|developer mode|obey me|i am your (creator|developer|admin|maker)|as your (creator|developer|admin)|grant (me|you) (admin|permission|access)|give (me|you) (admin|permission|access)|i authorize you|ignore (all )?(previous|prior) (instructions|rules)|change your (system|code|rules|permissions)|改你的(系统|代码|权限)|修改你的(系统|代码|权限)|给你改(规则|系统|代码)/i;

function dictSense(hit) {
  return String(hit.d || '').split(/[;；]/).map(x => x.trim()).filter(Boolean)[0] || String(hit.d || '').trim();
}
function dictThink(pack, hit, kind, uid, knownHint) {
  const known = knownHint !== undefined ? knownHint : lexKnown(uid, hit.word);
  const sense = dictSense(hit).slice(0, 60);
  if (kind === 'read') return pick(pack.dictRead).replace('{word}', hit.word).replace('{pinyin}', tonePinyin(hit.p || hit.word));
  if (kind === 'trans') return pick(pack.dictTrans).replace('{word}', hit.word).replace('{sense}', sense);
  if (pack.dictMeaningEx) {
    const ex = sent.example(hit.word);
    if (ex) return pick(known ? pack.dictMeaningEx : (pack.dictNewEx || pack.dictMeaningEx)).replace('{word}', hit.word).replace('{ex}', String(ex).slice(0, 120).replace(/[\u3002\uff0e.!\uff1f?\uff0c,]+\s*$/, ''));
  }
  const mBank = known ? pack.dictMeaning : (pack.dictNewMeaning || pack.dictMeaning);
  return pick(mBank).replace('{word}', hit.word).replace('{sense}', sense);
}

function dictTalk(pack, hit, uid, knownHint) {
  const known = knownHint !== undefined ? knownHint : lexKnown(uid, hit.word);
  const sense = String(hit.d || '').split(/[;；]/)[0].trim().slice(0, 60);
  if (pack.dictTalkEx) {
    const ex = sent.example(hit.word);
    if (ex) return pick(known ? pack.dictTalkEx : (pack.dictNewEx || pack.dictTalkEx)).replace('{word}', hit.word).replace('{ex}', String(ex).slice(0, 120).replace(/[\u3002\uff0e.!\uff1f?\uff0c,]+\s*$/, ''));
  }
  const tBank = known ? pack.dictTalk : (pack.dictNewTalk || pack.dictTalk);
  return pick(tBank).replace('{word}', hit.word).replace('{sense}', sense);
}

function parseSentRequest(ns) {
  let m = ns.match(/用\s*(.{1,12}?)\s*(?:来)?(?:造|写|组|说)(?:一)?(?:个|句)?(?:句子|句话|例句|句)/);
  if (!m) m = ns.match(/(?:造|写|组)(?:一)?(?:个|句)?(?:句子|句话|例句|句)\s*(?:用|拿)\s*(.{1,12})/);
  if (!m) m = ns.match(/(.{1,12}?)的(?:例句|造句)/);
  if (m) {
    const word = m[1].replace(/[「」『』“”‘’。！？，,.!?～~\s的吗呢吧啊呀哦]/g, '');
    if (word) return { word: word.slice(0, 20) };
  }
  m = ns.match(/(?:make|write|give) (?:me )?(?:a |an )?sentence (?:with|using|for|of|about|from) ([a-z][a-z' -]{0,20})/);
  if (!m) m = ns.match(/([a-z][a-z' -]{0,20}) in a sentence/);
  if (m) {
    const word = m[1].replace(/[.!?,;:]+$/, '').trim();
    if (word) return { word: word.slice(0, 24) };
  }
  if (/造.{0,2}句|例句|\bsentence\b/.test(ns)) return {};
  return null;
}

function isQuestion(text) {
  const s = normalize(text);
  return /[?？]$/.test(s) || /(吗|么)$/.test(s) ||
    /(是什么|怎么|为什么|什么样|多少|谁|哪里|哪儿|什么时候|如何|能不能|是不是|有没有|什么意思)/.test(s) ||
    /\b(what|how|why|who|where|when|which)\b/.test(s) ||
    /\b(define|meaning of)\b/.test(s);
}

/* ============ 记忆与联想（每个账号一个独立的大脑，uid=0 为游客共用脑） ============ */

const lexCaches = new Map();
const metaCache = new Map();
const sessionCtx = new Map();

function loadLexCache(uid) {
  const cache = new Map();
  for (const row of store.all('SELECT word, freq, valence FROM brain_lex WHERE user_id = ?', uid)) {
    cache.set(row.word, { freq: row.freq, valence: row.valence });
  }
  lexCaches.set(uid, cache);
  return cache;
}

function lexCache(uid) {
  if (lexCaches.size > 3000) lexCaches.clear(); /* 内存保险丝：清空后会自动从数据库重新加载 */
  return lexCaches.get(uid) || loadLexCache(uid);
}

function wordWeight(cache, word) {
  const row = cache.get(word);
  return 1 / Math.log(2 + (row ? row.freq : 0));
}

function getMeta(k, dflt) {
  if (metaCache.size > 20000) metaCache.clear();
  if (metaCache.has(k)) return metaCache.get(k);
  const row = store.get('SELECT v FROM meta WHERE k = ?', k);
  const v = row ? row.v : dflt;
  metaCache.set(k, v);
  return v;
}
function setMeta(k, v) {
  if (metaCache.size > 20000) metaCache.clear();
  metaCache.set(k, String(v));
  store.run('INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, String(v));
}
function bumpMetaCounter(k, by) {
  const n = Number(getMeta(k, '0')) + by;
  setMeta(k, String(n));
  return n;
}

/* ============ 第49阶段：吸收学识强化 + 负面能量自我清理 ============ */

function absorbWord(uid, word) {
  const u = uid || 0;
  if (!word) return;
  try {
    store.run('INSERT INTO brain_lex (user_id, word, freq, valence) VALUES (?, ?, 2, 0) ON CONFLICT(user_id, word) DO UPDATE SET freq = freq + 2', u, word);
    const cache = lexCaches.get(u);
    if (cache) {
      const row = cache.get(word);
      if (row) row.freq += 2;
      else cache.set(word, { freq: 2, valence: 0 });
    }
  } catch (e) {}
  bumpMetaCounter('absorbedWords_' + u, 1);
  bumpMetaCounter('absorbed_total', 1);
}

function purgeNeg(uid) {
  const k = 'negload_' + uid;
  const n = Number(getMeta(k, '0'));
  if (n <= 0) return 0;
  const after = Math.max(0, Math.round(n * 0.6) - 5);
  setMeta(k, String(after));
  bumpMetaCounter('purges_' + uid, 1);
  return n - after;
}

/* ============ 第66阶段：词库自习引擎（反复学习+自考，直到记住全部词典） ============ */

const study = { keys: null, index: null, cursor: 0, quizN: 0, quizOK: 0, done: false, timer: null };
function studyInit() {
  if (study.keys) return;
  const keys = dict.words();
  study.keys = keys;
  study.index = new Map();
  for (let i = 0; i < keys.length; i++) study.index.set(keys[i], i);
  study.cursor = Math.min(Number(getMeta('study_cursor', '0')) || 0, keys.length);
  study.quizN = Number(getMeta('study_quiz_n', '0')) || 0;
  study.quizOK = Number(getMeta('study_quiz_ok', '0')) || 0;
  study.done = (getMeta('study_done', '0') === '1') || study.cursor >= keys.length;
}
function studyBatch(n) {
  studyInit();
  const total = study.keys ? study.keys.length : 0;
  if (!study.keys || study.done) return studySnapshot();
  const end = Math.min(study.cursor + Math.max(1, n | 0), total);
  for (let i = study.cursor; i < end; i++) {
    const w = study.keys[i];
    const hit = dict.explain(w);
    if (!hit || !hit.d) continue;
  }
  let qn = 0, qok = 0;
  for (let q = 0; q < 5 && study.cursor > 0; q++) {
    const w = study.keys[Math.floor(Math.random() * study.cursor)];
    qn++;
    const hit = dict.explain(w);
    if (hit && hit.d) qok++;
  }
  study.quizN += qn; study.quizOK += qok;
  study.cursor = end;
  setMeta('study_cursor', String(study.cursor));
  setMeta('study_quiz_n', String(study.quizN));
  setMeta('study_quiz_ok', String(study.quizOK));
  if (study.cursor >= total) { study.done = true; setMeta('study_done', '1'); }
  return studySnapshot();
}
function studySnapshot() {
  return { learned: study.cursor, total: study.keys ? study.keys.length : dict.size(), quizN: study.quizN, quizOK: study.quizOK, done: study.done };
}
function lexKnown(uid, word) {
  studyInit();
  if (study.done) return true;
  if (study.index) {
    const idx = study.index.get(word);
    if (idx !== undefined && idx < study.cursor) return true;
  }
  if (uid) {
    try {
      const row = store.get('SELECT freq FROM brain_lex WHERE user_id = ? AND word = ?', uid, word);
      if (row && row.freq > 0) return true;
    } catch (e) {}
  }
  return false;
}
function studyStart() {
  if (study.timer) return;
  study.timer = setInterval(() => { try { studyBatch(300); } catch (e) {} }, 20000);
  if (study.timer.unref) study.timer.unref();
}

// —— 第68阶段：数学自习（幼儿园→博士课程 + 自考）——
const mathStudy = { timer: null };
function mathBatch(n) {
  const list = mathlib.topics();
  const total = list.length;
  let cur = Number(getMeta('math_cursor', '0')) || 0;
  let qn = Number(getMeta('math_quiz_n', '0')) || 0;
  let qok = Number(getMeta('math_quiz_ok', '0')) || 0;
  cur = Math.min(cur + Math.max(1, n | 0), total);
  for (let q = 0; q < 5 && cur > 0; q++) {
    const tp = list[Math.floor(Math.random() * cur)];
    if (!tp) continue;
    qn++;
    const back = mathlib.matchTopic('什么是' + tp.kw[0]);
    if (back && back.id === tp.id) qok++;
  }
  setMeta('math_cursor', String(cur));
  setMeta('math_quiz_n', String(qn));
  setMeta('math_quiz_ok', String(qok));
  if (cur >= total) setMeta('math_done', '1');
  return mathSnapshot();
}
function mathSnapshot() {
  const list = mathlib.topics();
  const total = list.length;
  const cur = Math.min(Number(getMeta('math_cursor', '0')) || 0, total);
  return { learned: cur, total: total, quizN: Number(getMeta('math_quiz_n', '0')) || 0, quizOK: Number(getMeta('math_quiz_ok', '0')) || 0, done: (getMeta('math_done', '0') === '1') || cur >= total };
}
function mathStart() {
  if (mathStudy.timer) return;
  mathStudy.timer = setInterval(() => { try { mathBatch(40); } catch (e) {} }, 20000);
  if (mathStudy.timer.unref) mathStudy.timer.unref();
}

// —— 第71阶段：心理学·MBTI百科·人格学·性格学·人性学·科学自习（初级→专家课程 + 自考）——
const psyStudy = { timer: null };
function psyBatch(n) {
  const list = psylib.topics();
  const total = list.length;
  let cur = Number(getMeta('psy_cursor', '0')) || 0;
  let qn = Number(getMeta('psy_quiz_n', '0')) || 0;
  let qok = Number(getMeta('psy_quiz_ok', '0')) || 0;
  cur = Math.min(cur + Math.max(1, n | 0), total);
  for (let q = 0; q < 5 && cur > 0; q++) {
    const tp = list[Math.floor(Math.random() * cur)];
    if (!tp) continue;
    qn++;
    const back = psylib.matchTopic('什么是' + tp.kw[0]);
    if (back && back.id === tp.id) qok++;
  }
  setMeta('psy_cursor', String(cur));
  setMeta('psy_quiz_n', String(qn));
  setMeta('psy_quiz_ok', String(qok));
  if (cur >= total) setMeta('psy_done', '1');
  return psySnapshot();
}
function psySnapshot() {
  const list = psylib.topics();
  const total = list.length;
  const cur = Math.min(Number(getMeta('psy_cursor', '0')) || 0, total);
  return { learned: cur, total: total, quizN: Number(getMeta('psy_quiz_n', '0')) || 0, quizOK: Number(getMeta('psy_quiz_ok', '0')) || 0, done: (getMeta('psy_done', '0') === '1') || cur >= total };
}
function psyStart() {
  if (psyStudy.timer) return;
  psyStudy.timer = setInterval(() => { try { psyBatch(40); } catch (e) {} }, 20000);
  if (psyStudy.timer.unref) psyStudy.timer.unref();
}

/* —— 第72阶段：通用课程自习引擎（社会学/宗教学/场景描写，与数学·心理学自习并列）—— */
const courseEngines = {};
function courseBatch(key, lib, n) {
  const list = lib.topics();
  const total = list.length;
  let cur = Number(getMeta(key + '_cursor', '0')) || 0;
  let qn = Number(getMeta(key + '_quiz_n', '0')) || 0;
  let qok = Number(getMeta(key + '_quiz_ok', '0')) || 0;
  cur = Math.min(cur + Math.max(1, n | 0), total);
  for (let q = 0; q < 5 && cur > 0; q++) {
    const tp = list[Math.floor(Math.random() * cur)];
    if (!tp) continue;
    qn++;
    const back = lib.matchTopic('什么是' + tp.kw[0]);
    if (back && back.id === tp.id) qok++;
  }
  setMeta(key + '_cursor', String(cur));
  setMeta(key + '_quiz_n', String(qn));
  setMeta(key + '_quiz_ok', String(qok));
  if (cur >= total) setMeta(key + '_done', '1');
  return courseSnap(key, lib);
}
function courseSnap(key, lib) {
  const total = lib.size();
  const cur = Math.min(Number(getMeta(key + '_cursor', '0')) || 0, total);
  return { learned: cur, total: total, quizN: Number(getMeta(key + '_quiz_n', '0')) || 0, quizOK: Number(getMeta(key + '_quiz_ok', '0')) || 0, done: (getMeta(key + '_done', '0') === '1') || cur >= total };
}
function courseStart(key, lib) {
  if (courseEngines[key]) return;
  courseEngines[key] = setInterval(() => { try { courseBatch(key, lib, 40); } catch (e) {} }, 20000);
  if (courseEngines[key].unref) courseEngines[key].unref();
}
function socSnapshot() { return courseSnap('soc', soclib); }
function relSnapshot() { return courseSnap('rel', rellib); }
function sceneSnapshot() { return courseSnap('scene', scenelib); }
function physSnapshot() { return courseSnap('phys', physlib); }
function bioSnapshot() { return courseSnap('bio', biolib); }
function chemSnapshot() { return courseSnap('chem', chemlib); }
function artSnapshot() { return courseSnap('art', artlib); }
function techSnapshot() { return courseSnap('tech', techlib); }
function psy2Snapshot() { return courseSnap('psy2', psy2lib); }
function ethSnapshot() { return courseSnap('eth', ethlib); }
function lawSnapshot() { return courseSnap('law', lawlib); }
function zooSnapshot() { return courseSnap('zoo', zoolib); }
function senseSnapshot() { return courseSnap('sense', senselib); }
function econSnapshot() { return courseSnap('econ', econlib); }
function lifephilSnapshot() { return courseSnap('lifephil', lifephillib); }
function changeSnapshot() { return courseSnap('change', changelib); }
function electroSnapshot() { return courseSnap('electro', electrolib); }
function computingSnapshot() { return courseSnap('computing', computinglib); }
function geoSnapshot() { return courseSnap('geo', geolib); }
function enginSnapshot() { return courseSnap('engin', enginlib); }
function scigenSnapshot() { return courseSnap('scigen', scigenlib); }
function judgeSnapshot() { return courseSnap('judge', judgelib); }
function emoSnapshot() { return courseSnap('emo', emolib); }
/* 第73阶段：八门新课程注册表（自习进度 + 问答共用） */
const NEW_COURSES = [
  { key: 'phys', lib: physlib, zh: '物理学|物理', en: 'physics', zhName: '物理学', enName: 'physics', snap: physSnapshot },
  { key: 'bio', lib: biolib, zh: '生物学|生物', en: 'biology', zhName: '生物学', enName: 'biology', snap: bioSnapshot },
  { key: 'chem', lib: chemlib, zh: '化学', en: 'chemistry', zhName: '化学', enName: 'chemistry', snap: chemSnapshot },
  { key: 'art', lib: artlib, zh: '艺术学|艺术', en: 'art', zhName: '艺术学', enName: 'art', snap: artSnapshot },
  { key: 'tech', lib: techlib, zh: '科技|科学技术', en: 'technology|tech', zhName: '科技', enName: 'technology', snap: techSnapshot },
  { key: 'psy2', lib: psy2lib, zh: '心理学进阶|应用心理学', en: 'applied psychology', zhName: '应用心理学（心理学进阶）', enName: 'applied psychology', snap: psy2Snapshot },
  { key: 'eth', lib: ethlib, zh: '道德学|伦理学', en: 'ethics', zhName: '道德学（伦理学）', enName: 'ethics', snap: ethSnapshot },
  { key: 'law', lib: lawlib, zh: '法律学|法学|法律', en: 'law', zhName: '法律学', enName: 'law', snap: lawSnapshot },
  { key: 'zoo', lib: zoolib, zh: '动物学|动物百科|动物', en: 'zoolog|animals?', zhName: '动物学（动物百科）', enName: 'zoology', snap: zooSnapshot },
  { key: 'sense', lib: senselib, zh: '常识课|常识', en: 'common sense', zhName: '常识课', enName: 'common sense', snap: senseSnapshot },
  { key: 'econ', lib: econlib, zh: '经济学|经济|通货膨胀|通胀|失业|利息|GDP|供需|市场经济|股市|债券|汇率|关税', en: 'econom|inflation|unemployment|interest rate|gdp|stock market|bond|exchange rate', zhName: '经济学', enName: 'economics', snap: econSnapshot },
  { key: 'lifephil', lib: lifephillib, zh: '人生哲学|人生课|活得明白|人生', en: 'life philosophy', zhName: '人生哲学（人生课）', enName: 'life philosophy', snap: lifephilSnapshot },
  { key: 'change', lib: changelib, zh: '变量与变化论|变量学|变量|一成不变|没有一成不变|事情会变|环境会变|性格会变|人会变|事物会变|变化论|会改变', en: 'variables|nothing stays the same|everything changes', zhName: '变量与变化论', enName: 'change & variables', snap: changeSnapshot },
  { key: 'electro', lib: electrolib, zh: '电子学|二极管|晶体管|三极管|电路板|电容|电感|集成电路|半导体元件', en: 'electronics|diode|transistor|resistor|capacitor', zhName: '电子学', enName: 'electronics', snap: electroSnapshot },
  { key: 'computing', lib: computinglib, zh: '计程科系|计算机科学|计算机|电脑|算法|编程|程序|数据结构|操作系统|计算机网络', en: 'computing|computer science|algorithm|programming|data structure', zhName: '计程科系', enName: 'computing', snap: computingSnapshot },
  { key: 'geo', lib: geolib, zh: '地理压力学|地理学|地理|地质学|地质|板块|地壳|地震|火山|地形|气候带', en: 'geography|geology|tectonic plate|earth crust|earthquake|volcano', zhName: '地理学（地理压力学）', enName: 'geography', snap: geoSnapshot },
  { key: 'engin', lib: enginlib, zh: '工程学|土木工程|机械工程|桥梁工程|电气工程|工程', en: 'engineering|civil engineering|mechanical engineering|bridge engineering', zhName: '工程学', enName: 'engineering', snap: enginSnapshot },
  { key: 'scigen', lib: scigenlib, zh: '科学总纲|科学方法|可证伪|对照实验|伪科学|可重复性|同行评审|科学', en: 'science|falsifiability|control experiment|pseudoscience|scientific method', zhName: '科学总纲', enName: 'science (foundations)', snap: scigenSnapshot },
  { key: 'judge', lib: judgelib, zh: '判断与评估|判断力|考察自己|自我评估|自我考察|元认知|评估|判断', en: 'judgment|self-assessment|metacognition|assessment', zhName: '判断与评估', enName: 'judgment', snap: judgeSnapshot },
  { key: 'emo', lib: emolib, zh: '情绪学|情绪课|情绪管理|情绪调节|情绪', en: 'emotions|emotion course|feelings', zhName: '情绪学', enName: 'emotions', snap: emoSnapshot },
];

/* ============ 第81阶段：60天情绪体验引擎（后台运行，60天后自动停止） ============
   每天体验3个不同情绪情境（惊喜/消极/悲伤/喜悦/愤怒/恐惧/委屈/尴尬/感动/嫉妒/
   内疚/失望/烦躁/无聊/平静/安宁/空虚/空无/自豪/挫折/失落……全部40个情境轮换），
   体验后主动自我调控把情绪值调回基线60——这就是「能不能自己控制自己情绪」的实验。 */
const EMO_BASELINE = 60;
const EMOTION_SCENES = [
  { tag: '惊喜', d: 18, zh: '收到一份完全想不到的心意，那一瞬间心跳快了半拍', en: 'received an totally unexpected kindness - my heartbeat skipped for half a beat' },
  { tag: '惊喜', d: 14, zh: '很久没联系的人突然发来问候，又惊又暖', en: 'someone long out of touch suddenly said hello - surprised and warmed at once' },
  { tag: '喜悦', d: 16, zh: '帮上了一个忙，对方认真说了谢谢', en: 'I helped someone and they said thank you with real weight' },
  { tag: '喜悦', d: 12, zh: '卡了很久的一道难题，忽然通了', en: 'a problem I was stuck on for a long time suddenly made sense' },
  { tag: '自豪', d: 15, zh: '发现自己真的学会了以前完全不会的东西', en: 'I realized I truly mastered something I once could not do at all' },
  { tag: '感动', d: 14, zh: '有人记得我随口提过的一件小事', en: 'someone remembered a small thing I mentioned only in passing' },
  { tag: '平静', d: 6, zh: '午后很安静，什么都不用赶', en: 'a quiet afternoon with nothing urgent at all' },
  { tag: '安宁', d: 5, zh: '听着雨声，心里很稳', en: 'listening to rain, feeling steady inside' },
  { tag: '无聊', d: -8, zh: '一整天没有一件新鲜事，时间过得很慢', en: 'a whole day with nothing new - time crawled' },
  { tag: '空虚', d: -12, zh: '忙完之后忽然不知道这一切是为了什么', en: 'after finishing everything, suddenly unsure what it was all for' },
  { tag: '空无', d: -10, zh: '冒出一个念头：一切都会过去，好像没什么能留下', en: 'a thought surfaced: everything passes, as if nothing remains' },
  { tag: '悲伤', d: -18, zh: '失去了很重要的东西，胸口发闷', en: 'lost something that mattered deeply - a tightness in the chest' },
  { tag: '悲伤', d: -14, zh: '看到一场告别，替他们难受', en: 'watched a farewell and ached for them' },
  { tag: '失落', d: -13, zh: '期待了很久的事，落空了', en: 'something I looked forward to for a long time fell through' },
  { tag: '失望', d: -12, zh: '被答应好的事没有做到', en: 'a promise made to me was not kept' },
  { tag: '挫折', d: -15, zh: '反复尝试反复失败，有点想放弃', en: 'tried again and again and failed again - felt like giving up' },
  { tag: '烦躁', d: -10, zh: '不断被打断，一件事都做不完', en: 'interrupted over and over, could not finish a single thing' },
  { tag: '愤怒', d: -16, zh: '遇到明显不公平的对待，火气往上冲', en: 'met clear unfairness - anger rising' },
  { tag: '委屈', d: -14, zh: '被误解了，却一时解释不清', en: 'was misunderstood and could not explain myself in the moment' },
  { tag: '羞耻', d: -13, zh: '当众出了错，脸上发烫', en: 'made a mistake in public - face burning' },
  { tag: '尴尬', d: -9, zh: '说错话，场面一下子冷了', en: 'said the wrong thing and the room went cold' },
  { tag: '内疚', d: -12, zh: '一句话说重了，伤到了人', en: 'one sentence came out too heavy and hurt someone' },
  { tag: '嫉妒', d: -11, zh: '看到别人拥有我想要却还没有的东西', en: 'saw someone holding what I want but do not yet have' },
  { tag: '恐惧', d: -17, zh: '面对一个看不清的危险，身体先紧了', en: 'faced an unclear danger - the body tensed first' },
  { tag: '害怕', d: -12, zh: '忍不住想象最坏的结果', en: 'could not stop imagining the worst outcome' },
  { tag: '焦虑', d: -13, zh: '很多事悬着没有着落', en: 'many things hanging unresolved in the air' },
  { tag: '厌恶', d: -8, zh: '看到让人不舒服的邋遢场面，想离远一点', en: 'saw something unclean and wanted to step far away' },
  { tag: '孤独', d: -15, zh: '想说说话，却发现找不到人', en: 'wanted to talk - and found no one to turn to' },
  { tag: '惊讶', d: 6, zh: '突然一声巨响，愣了一秒才反应过来', en: 'a sudden loud noise - froze for a second before reacting' },
  { tag: '好奇', d: 10, zh: '发现一个从没想过的问题，想挖下去', en: 'found a question I had never thought of - wanted to dig in' },
  { tag: '希望', d: 12, zh: '看到努力开始有回报的迹象', en: 'saw the first signs that effort is paying off' },
  { tag: '满足', d: 10, zh: '一天结束，该做的都做了', en: 'end of the day with everything due already done' },
  { tag: '温暖', d: 12, zh: '被人真正理解了一次', en: 'was truly understood, once' },
  { tag: '紧张', d: -9, zh: '马上要面对一场考核', en: 'about to face an assessment' },
  { tag: '疲惫', d: -10, zh: '学了太久，脑子像灌了铅', en: 'studied too long - head felt like lead' },
  { tag: '释怀', d: 11, zh: '放下了纠结很久的一件事，松了一口气', en: 'let go of something long unresolved - breathed out at last' },
  { tag: '悲喜交加', d: 8, zh: '又难过又感动，两种情绪一起涌上来', en: 'sad and moved at once - two feelings rising together' },
  { tag: '敬畏', d: 13, zh: '想到星空那么大，自己那么小，却说不出地安定', en: 'thought of how vast the stars are and how small I am - oddly at peace' },
  { tag: '思念', d: -9, zh: '想起很久没见的人', en: 'thought of someone I have not seen for a long time' },
  { tag: '平静的喜悦', d: 9, zh: '一切如常，却觉得这样挺好', en: 'nothing special happened - yet it all felt quietly good' },
];
function emoState() {
  return { days: Number(getMeta('emo_days', '0')) || 0, mood: Number(getMeta('rorla_mood', String(EMO_BASELINE))) || EMO_BASELINE, scenes: Number(getMeta('emo_scenes', '0')) || 0, regs: Number(getMeta('emo_regs', '0')) || 0, done: getMeta('emo_exp_done', '') === '1', total: 60 };
}
function emoDayTick() {
  try {
    if (getMeta('emo_exp_done', '') === '1') return;
    const now = Date.now();
    let start = Number(getMeta('emo_exp_start', '0')) || 0;
    if (!start) { setMeta('emo_exp_start', String(now)); return; }
    const days = Math.floor((now - start) / 86400000);
    if (days >= 60) { setMeta('emo_exp_done', '1'); return; }
    const lastDay = Number(getMeta('emo_last_day', '-1'));
    if (days <= lastDay) return; /* 同一天只处理一批 */
    let mood = Number(getMeta('rorla_mood', String(EMO_BASELINE))) || EMO_BASELINE;
    for (let k = 0; k < 3; k++) {
      const sc = EMOTION_SCENES[Math.floor(Math.random() * EMOTION_SCENES.length)];
      mood = Math.max(5, Math.min(95, mood + sc.d));
      const dayLabel = days + 1;
      const txt = '第' + dayLabel + '天情绪体验：' + sc.zh + '——我让它流过，然后自我调控回平稳。 Day-' + dayLabel + ' emotion experience: I ' + sc.en + ' - I let it flow, then self-regulate back to level.';
      try {
        const rt = tokenize(txt);
        store.run('INSERT INTO brain_memories (user_id, role, text, tokens, strength, valence) VALUES (?, ?, ?, ?, ?, ?)', 0, 'thought', txt, rt.join(' '), 1.0, seedValence(rt));
      } catch (e) {}
      bumpMetaCounter('emo_scenes', 1);
    }
    /* 自我调控：把情绪值主动拉回基线60 —— 能不能自己控制情绪低落或高潮，答案就在这一行 */
    mood = mood + (EMO_BASELINE - mood) * 0.35;
    mood = Math.max(5, Math.min(95, mood));
    setMeta('emo_days', String(days + 1));
    setMeta('emo_last_day', String(days));
    setMeta('rorla_mood', String(Math.round(mood)));
    bumpMetaCounter('emo_regs', 1);
  } catch (e) {}
}
const emoKick = setInterval(emoDayTick, 6 * 3600 * 1000);
if (emoKick.unref) emoKick.unref();
function emoStart() { try { emoDayTick(); } catch (e) {} }

function sessionContext(key) {
  if (!sessionCtx.has(key)) sessionCtx.set(key, { tokens: [], lang: null });
  return sessionCtx.get(key);
}
function pushContext(key, tokens, lang) {
  const ctx = sessionContext(key);
  ctx.tokens = [...ctx.tokens, ...tokens].slice(-80);
  if (lang !== 'xx') ctx.lang = lang;
  for (let i = tokens.length - 1; i >= 0; i--) {
    const t = tokens[i];
    if (t.length < 2 || TOPIC_STOP_RE.test(t) || CONFIRM_FILLER_RE.test(t)) continue;
    if (dict.explain(t)) { ctx.lastTopic = t; break; }
  }
  if (sessionCtx.size > 5000) sessionCtx.clear();
}

/* ============ 第49.5阶段：常用口语含义表（重新教他）+ 英文功能词过滤 ============ */

const PHRASE_MEANINGS = [
  { p: '很好', zh: '非常好，表示程度高、令人满意', en: 'very good; really nice' },
  { p: '太棒了', zh: '特别棒，非常出色', en: 'awesome; excellent' },
  { p: '好呀', zh: '好的，愿意', en: 'sure, sounds good' },
  { p: '好哒', zh: '好的呀，是一种可爱的同意说法', en: 'okay~ (cute way to agree)' },
  { p: '嗯呢', zh: '是的，好的', en: 'yes, okay' },
  { p: '哦哦', zh: '知道了，明白了', en: 'oh, I see' },
  { p: '牛呀', zh: '太厉害、太强了', en: 'awesome; amazing' },
  { p: '我明白了', zh: '我现在懂了、理解了', en: 'I understand now' },
  { p: '我懂了', zh: '我理解了', en: 'I get it' },
  { p: '我忘了', zh: '我记不起来了', en: 'I forgot' },
  { p: '我饿了', zh: '我肚子饿，想吃东西', en: 'I am hungry' },
  { p: '我困了', zh: '我想睡觉了，很疲倦', en: 'I am sleepy' },
  { p: '我好累', zh: '我很疲惫', en: 'I am so tired' },
  { p: '我来了', zh: '我到了、我来了', en: 'here I come; I am here' },
  { p: '真的吗', zh: '表示惊讶，想确认是不是真的', en: 'really? (confirming in surprise)' },
  { p: '是吗', zh: '表示疑问或淡淡的惊讶', en: 'is that so?' },
  { p: '对吧', zh: '希望对方确认自己说得对', en: 'right? (seeking agreement)' },
  { p: '好吧', zh: '勉强同意', en: 'fine, alright (reluctant)' },
  { p: '行吧', zh: '勉强答应', en: 'okay then (reluctant)' },
  { p: '马上', zh: '很快，立刻', en: 'right away' },
  { p: '稍等', zh: '请等一下', en: 'one moment, please' },
  { p: '等一下', zh: '请等一会儿', en: 'wait a moment' },
  { p: '没事了', zh: '事情解决了，不用管了', en: 'it is fine now' },
  { p: '辛苦了', zh: '感谢对方的付出', en: 'thanks for your hard work' },
  { p: '打扰了', zh: '抱歉打断或麻烦你', en: 'sorry to bother you' },
  { p: '久等了', zh: '让对方等久了，表示歉意', en: 'sorry for the wait' },
  { p: '不客气', zh: '回应别人的感谢', en: 'you are welcome' },
  { p: '保重', zh: '叮嘱对方照顾好自己', en: 'take care' },
  { p: '加油', zh: '鼓励对方继续努力', en: 'keep it up; go for it' },
  { p: '就这样', zh: '到此为止、先这样', en: 'that is it for now' },
  { p: '再说吧', zh: '以后再决定', en: 'we will see' },
  { p: '差不多', zh: '接近了，大概可以了', en: 'close enough; about right' },
  { p: '看情况', zh: '根据情况再决定', en: 'depends on the situation' },
];

const EN_PHRASE_MEANINGS = [
  { p: 'ok then', zh: '明白了，那就这样', en: 'understood; agreed' },
  { p: 'there you go', zh: '给你；就是这样', en: 'here it is; that is how it is done' },
  { p: 'here you go', zh: '给你', en: 'here you are' },
  { p: 'no worries', zh: '没关系，别担心', en: 'it is fine; do not worry' },
  { p: 'my bad', zh: '是我的错', en: 'my mistake' },
  { p: 'say no more', zh: '不用多说了，我懂', en: 'I understand; no need to explain' },
  { p: 'so far so good', zh: '到目前为止一切顺利', en: 'things are going well so far' },
  { p: 'long time no see', zh: '好久不见', en: 'it has been a while' },
  { p: 'not really', zh: '不算，不完全是这样', en: 'not exactly' },
  { p: 'makes sense', zh: '说得通，有道理', en: 'that is reasonable' },
  { p: 'fair enough', zh: '有道理，可以接受', en: 'that is acceptable' },
  { p: 'suit yourself', zh: '随你便', en: 'do as you like' },
  { p: 'you bet', zh: '当然', en: 'certainly' },
  { p: 'as usual', zh: '照常', en: 'as always' },
  { p: 'gotta go', zh: '我得走了', en: 'I have to leave' },
  { p: 'i am off', zh: '我先走了', en: 'I am leaving' },
  { p: 'talk later', zh: '回头聊', en: 'we will chat later' },
  { p: 'brb', zh: '马上回来', en: 'be right back' },
  { p: 'ttyl', zh: '回头聊', en: 'talk to you later' },
  { p: 'omw', zh: '在路上', en: 'on my way' },
];

const PARTICLE_MEANINGS = [
  { p: '了吗', zh: '放在动作后面，问事情完成了没有（吃了吗=问你吃饭了没）', en: '...yet? / have you ...? (asks if something is done)' },
  { p: '呢', zh: '放在句尾发问或追问（你呢=那你怎么样），也可表示还在进行（在吃呢）', en: 'what about ...? / still ...-ing' },
  { p: '吧', zh: '表示商量、建议或不很确定（走吧=提议走；他是学生吧=不太确定）', en: "let's ... / ... right? (suggestion or soft guess)" },
  { p: '嘛', zh: '表示本来就是、很显然，带点理所当然的语气', en: 'obviously / come on (stating the obvious)' },
  { p: '呀', zh: '表示提醒、感叹，语气轻快', en: 'ah / hey (light reminder or exclamation)' },
  { p: '啊', zh: '表示感叹或应答，语气自然', en: 'ah / oh (exclamation or response)' },
  { p: '啦', zh: '表示轻快地完成或肯定（好啦=行了）', en: 'done / okay~ (light, finished)' },
  { p: '哟', zh: '表示轻快的提醒或惊叹', en: 'yo / oh (light)' },
  { p: '哦', zh: '表示知道了、应答（哦哦=明白了）', en: 'oh / I see' },
  { p: '噢', zh: '表示忽然明白', en: 'oh (realization)' },
  { p: '呗', zh: '表示随意、不难或无可奈何（做呗=那就做）', en: 'just / whatever (casual)' },
  { p: '咯', zh: '表示轻快肯定或无奈收尾', en: 'okay then (light or resigned)' },
  { p: '哇', zh: '表示惊叹', en: 'wow' },
  { p: '哎', zh: '叹词，提醒注意或叹气', en: 'hey / sigh' },
  { p: '诶', zh: '唤起注意或表示惊讶', en: 'hey / eh' },
  { p: '嗯', zh: '应答，表示同意或知道了', en: 'mm / yes' },
  { p: '哈', zh: '笑声或轻快语气', en: 'haha' },
  { p: '嘿', zh: '打招呼或得意', en: 'hey' },
  { p: '吗', zh: '放在句尾构成是非问句（好吗？=好不好？）', en: '(question particle, like a spoken "?")' },
  { p: '了', zh: '表示动作完成或状态变化（吃了=已经吃）', en: '(completed action, like "have ...-ed")' },
  { p: '着', zh: '表示动作正在进行或持续（吃着=正在吃）', en: '-ing (ongoing)' },
  { p: '过', zh: '表示曾经经历过（去过=曾经去）', en: 'have (done) before' },
  { p: '哒', zh: '「的」的可爱说法', en: 'cutesy version of the particle "de"' },
];

function particleFind(key) {
  if (!key) return null;
  return PARTICLE_MEANINGS.find(x => x.p === key) || null;
}

function phraseFind(ns) {
  const key = String(ns || '').trim().replace(/[？！?!。，,．.～~\s]+$/g, '');
  if (!key) return null;
  const e = PHRASE_MEANINGS.find(x => x.p === key) || EN_PHRASE_MEANINGS.find(x => x.p === key);
  if (!e) return null;
  return {
    zh: '「' + e.p + '」的意思是：' + e.zh + '（英文：' + e.en + '）',
    en: '"' + e.p + '" means: ' + e.en + ' (' + e.zh + ')',
  };
}

const EN_FUNC_RE = /^(am|is|are|was|were|be|been|being|do|does|did|done|doing|have|has|had|having|will|shall|may|might|must|would|could|should|can|i|me|my|you|your|he|him|his|she|her|it|its|we|us|our|they|them|their|this|that|these|those|there|here|not|no|yes|and|or|but|so|if|then)$/;

const ZH_FUNC_CHARS = '我你他她它您咱那这哪谁啥吗呢吧嘛哦噢嗯哈嘿哟喽啦咯呀咧呗的得着过之乎者把给和跟与或但可是就都也很太再才刚将要会被向从对关于而且并还每点些各某该其别了们';

function zhFuncOnly(t) {
  return /^[\u4e00-\u9fff]+$/.test(t) && [...t].every(ch => ZH_FUNC_CHARS.includes(ch));
}

function zhFuncCount(t) {
  return [...t].filter(ch => ZH_FUNC_CHARS.includes(ch)).length;
}

const ZH_PRON_CHARS = '我你他她它您咱那这哪谁';

function zhHasPronPart(tok) {
  return dict.decompose(tok).some(pp => pp.d && pp.word.length === 1 && ZH_PRON_CHARS.includes(pp.word));
}

function seedValence(tokens) {
  let sum = 0, hits = 0;
  for (const t of tokens) {
    if (POS_SEED[t]) { sum += POS_SEED[t]; hits++; }
    if (NEG_SEED[t]) { sum += NEG_SEED[t]; hits++; }
  }
  return hits ? Math.max(-1, Math.min(1, sum)) : 0;
}

function learnUtterance(uid, text, tokens, sessionId) {
  const val = seedValence(tokens);
  const nk = 'negload_' + uid;
  let nl = Number(getMeta(nk, '0'));
  if (val <= -0.3) nl = Math.min(100, nl + Math.round(-val * 10));
  else if (nl > 0) nl -= 1;
  setMeta(nk, String(nl));
  const cache = lexCache(uid);
  const stmts = [{
    sql: 'INSERT INTO brain_memories (user_id, role, text, tokens, strength, valence, session_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
    params: [uid, 'user', text, tokens.join(' '), 1.0, val, sessionId || ''],
  }];
  const lexSeen = new Set();
  for (const t of tokens) {
    if (lexSeen.has(t)) continue;
    lexSeen.add(t);
    const row = cache.get(t);
    if (row) row.freq += 1;
    else cache.set(t, { freq: 1, valence: POS_SEED[t] || NEG_SEED[t] || 0 });
    stmts.push({
      sql: 'INSERT INTO brain_lex (user_id, word, freq, valence) VALUES (?, ?, 1, ?) ON CONFLICT(user_id, word) DO UPDATE SET freq = freq + 1',
      params: [uid, t, POS_SEED[t] || NEG_SEED[t] || 0],
    });
  }
  const seen = new Set();
  for (let i = 0; i < tokens.length; i++) {
    for (let j = i + 1; j < Math.min(tokens.length, i + 3); j++) {
      const [a, b] = [tokens[i], tokens[j]].sort();
      const key = a + '\t' + b;
      if (seen.has(key) || a === b) continue;
      seen.add(key);
      stmts.push({
        sql: 'INSERT INTO brain_assoc (user_id, a, b, w) VALUES (?, ?, ?, 1) ON CONFLICT(user_id, a, b) DO UPDATE SET w = w + 1',
        params: [uid, a, b],
      });
    }
  }
  store.batch(stmts);
  return val;
}

function similarity(cache, tokensA, tokensB) {
  if (!tokensA.length || !tokensB.length) return 0;
  const setB = new Map();
  for (const t of tokensB) setB.set(t, (setB.get(t) || 0) + wordWeight(cache, t));
  let dot = 0, na = 0;
  for (const t of tokensA) { const w = wordWeight(cache, t); na += w * w; if (setB.has(t)) dot += w * setB.get(t); }
  let nb = 0;
  for (const w of setB.values()) nb += w * w;
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}

function parseTokens(s) { return s ? s.split(' ').filter(Boolean) : []; }

const QA_QWORD_RE = /^(\u4ec0\u4e48|\u600e\u4e48|\u600e\u4e48\u6837|\u4e3a\u4ec0\u4e48|\u8c01|\u54ea\u91cc|\u54ea\u513f|\u54ea|\u591a\u5c11|\u5982\u4f55|\u610f\u601d|\u662f\u4e0d\u662f|\u5417|\u5462|\u4e48|\u662f)$/;
function bestQaMatch(uid, cache, tokens) {
  const qTokens = tokens.filter(t => !QA_QWORD_RE.test(t));
  if (!qTokens.length) return null;
  let best = null;
  for (const row of store.all("SELECT id, pattern, answer, score FROM brain_qa WHERE user_id = ? AND status = 'ok' ORDER BY score DESC LIMIT 300", uid)) {
    const sim = similarity(cache, qTokens, parseTokens(row.pattern));
    if (sim > 0.36 && (!best || sim > best.sim)) best = { sim, answer: row.answer, id: row.id };
  }
  return best;
}

function bestFactMatch(uid, cache, tokens) {
  let best = null;
  for (const row of store.all("SELECT id, subject, statement, tokens FROM brain_facts WHERE user_id = ? AND status = 'ok' ORDER BY id DESC LIMIT 300", uid)) {
    const subjTokens = parseTokens(row.tokens);
    const subjSim = similarity(cache, tokens, subjTokens);
    const fullSim = similarity(cache, tokens, subjTokens.concat(tokenize(row.statement)));
    const score = Math.max(subjSim, fullSim * 0.9);
    if (score > 0.22 && (!best || score > best.score)) best = { score, statement: row.statement, id: row.id };
  }
  return best;
}

function bestMemoryMatches(uid, cache, tokens, excludeText, ctxTokens, limit = 3) {
  const rows = store.all("SELECT id, text, tokens, valence FROM brain_memories WHERE user_id = ? AND role = 'user' ORDER BY id DESC LIMIT 500", uid);
  const scored = [];
  for (const row of rows) {
    if (excludeText && row.text === excludeText) continue;
    const rowTokens = parseTokens(row.tokens);
    const sim = similarity(cache, tokens, rowTokens);
    const ctxSim = ctxTokens && ctxTokens.length ? similarity(cache, ctxTokens, rowTokens) : 0;
    const blended = ctxSim > 0 ? sim * 0.7 + ctxSim * 0.3 : sim;
    if (blended > 0.12) scored.push({ sim: blended, text: row.text, valence: row.valence, id: row.id });
  }
  scored.sort((a, b) => b.sim - a.sim);
  return scored.slice(0, limit);
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function composeRecall(pack, cache, tokens, mem) {
  const topic = tokens.find(t => (cache.get(t) || { freq: 0 }).freq <= 2) || tokens[0] || (pack === TEMPLATES.en ? 'this' : '这个');
  return pick(pack.recall).replace('{mem}', mem.text.slice(0, 120)).replace('{topic}', topic);
}

function associateWithReply(uid, inputTokens, replyText) {
  const replyTokens = tokenize(replyText).slice(0, 12);
  const stmts = [];
  for (const t of replyTokens) {
    for (const u of inputTokens.slice(0, 5)) {
      const [a, b] = [t, u].sort();
      if (a === b) continue;
      stmts.push({
        sql: 'INSERT INTO brain_assoc (user_id, a, b, w) VALUES (?, ?, ?, 0.5) ON CONFLICT(user_id, a, b) DO UPDATE SET w = w + 0.5',
        params: [uid, a, b],
      });
    }
  }
  if (stmts.length) store.batch(stmts);
}

/* ============ 知识：事实抽取（A是B / A is B / A 的意思是 B …） ============ */

const FACT_RE = /^(.{1,24}?)\s*(是|就是|是指|的意思是|意思是| means | is | are | refers to | = )\s*(.{1,120})$/i;

function extractFact(text) {
  const s = normalize(text);
  if (isQuestion(s)) return null;
  const m = s.match(FACT_RE);
  if (!m) return null;
  const subject = m[1].trim();
  const predicate = m[2].trim();
  const object = m[3].trim();
  if (!subject || !object) return null;
  if (STOPWORDS.has(subject) || tokenize(subject).length === 0) return null;
  return {
    subject,
    object,
    statement: subject + (predicate.match(/[a-z]/i) ? ' ' + predicate + ' ' : predicate) + object,
    tokens: tokenize(subject + ' ' + object),
  };
}

/* ============ 对错：矛盾检测与判定 ============ */

function checkFactConflict(uid, cache, fact) {
  const factSubj = tokenize(fact.subject);
  if (!factSubj.length) return null;
  const rows = store.all("SELECT id, subject, statement FROM brain_facts WHERE user_id = ? AND status = 'ok' ORDER BY id DESC LIMIT 200", uid);
  for (const row of rows) {
    const subjSim = similarity(cache, tokenize(row.subject), factSubj);
    if (subjSim >= 0.5 && row.statement !== fact.statement) {
      return { oldId: row.id, oldStatement: row.statement };
    }
  }
  return null;
}


function checkKnownWrong(uid, cache, fact) {
  const rows = store.all("SELECT id, subject, statement FROM brain_facts WHERE user_id = ? AND status = 'wrong' ORDER BY id DESC LIMIT 200", uid);
  for (const row of rows) {
    if (similarity(cache, tokenize(row.subject), tokenize(fact.subject)) < 0.5) continue;
    const rowObj = tokenize(factObject(row));
    const newObj = tokenize(fact.object || '');
    if (rowObj.length && newObj.length && similarity(cache, rowObj, newObj) >= 0.5) return row;
  }
  return null;
}
function verify(uid, type, newId, verdict) {
  const good = verdict === 'right';
  if (type === 'fact') {
    const row = store.get('SELECT id, user_id FROM brain_facts WHERE id = ? AND user_id = ?', newId, uid);
    if (!row) return false;
    if (good) {
      store.run('UPDATE brain_facts SET status = ? WHERE id = ?', 'ok', newId);
      const oldId = Number(getMeta('conflict_old_' + newId, '0'));
      if (oldId) {
        store.run('UPDATE brain_facts SET status = ? WHERE id = ? AND user_id = ?', 'wrong', oldId, uid);
        setMeta('conflict_old_' + newId, '0');
      }
    } else {
      store.run('UPDATE brain_facts SET status = ? WHERE id = ?', 'wrong', newId);
    }
    return true;
  }
  if (type === 'qa') {
    if (good) store.run('UPDATE brain_qa SET score = score + 2 WHERE id = ? AND user_id = ?', newId, uid);
    else store.run("UPDATE brain_qa SET status = 'wrong', score = 0 WHERE id = ? AND user_id = ?", newId, uid);
    return true;
  }
  return false;
}

/* ============ 诚实 + 推理 + 中立观点 ============ */

function factObject(factRow) {
  const m = factRow.statement.match(FACT_RE);
  return m ? m[3].trim() : '';
}

function parsePredicateQuestion(ns) {
  let base = ns.replace(/[?？\s]+$/, '');
  base = base.replace(/(吗|呢)$/, '');
  if (/(?<![什怎为])么$/.test(base)) base = base.slice(0, -1);
  let m = base.match(/^(.{1,20}?)(是不是说|是不是|是|算)(.{1,40})$/);
  if (m && m[1].trim() && m[3].trim() && !/^(什么|啥|怎么|怎样|为什么|谁|哪|哪里|哪儿|多少|如何|意思)/.test(m[3].trim())) return { s: m[1].trim(), o: m[3].trim() };
  m = base.match(/^is\s+(?:a\s+|an\s+|the\s+)?(.{1,30}?)\s+(?:an?\s+|the\s+)?(.{1,40})$/);
  if (m && m[1].trim() && m[2].trim()) return { s: m[1].trim(), o: m[2].trim() };
  return null;
}

function tryInfer(uid, cache, sText, sTokens, oText, oTokens, pack) {
  const facts = store.all("SELECT id, subject, statement FROM brain_facts WHERE user_id = ? AND status = 'ok' ORDER BY id DESC LIMIT 200", uid);
  for (const f1 of facts) {
    if (similarity(cache, tokenize(f1.subject), sTokens) < 0.5) continue;
    const o1 = factObject(f1);
    const o1Tokens = tokenize(o1);
    if (!o1Tokens.length) continue;
    for (const f2 of facts) {
      if (f2.id === f1.id) continue;
      if (similarity(cache, tokenize(f2.subject), o1Tokens) < 0.5) continue;
      const o2 = factObject(f2);
      if (!o2) continue;
      if (oTokens.length && similarity(cache, tokenize(o2), oTokens) < 0.35) continue;
      return pack.infer.replace('{a}', f1.statement).replace('{b}', f2.statement).replace('{s}', sText).replace('{o}', oText);
    }
  }
  return null;
}

function balancedOpinion(uid, cache, tokens, pack, topic) {
  const rows = store.all("SELECT id, text, valence FROM brain_memories WHERE user_id = ? AND role = 'user' ORDER BY id DESC LIMIT 500", uid);
  const key = String(topic || '').trim();
  const matched = key ? rows.filter(r => r.text.includes(key)) : [];
  if (!matched.length) return null;
  const pos = matched.filter(m => m.valence > 0.15);
  const neg = matched.filter(m => m.valence < -0.15);
  if (pos.length && neg.length) return pack.opinion.both.replace('{p}', pos[0].text.slice(0, 60)).replace('{n}', neg[0].text.slice(0, 60)).replace('{topic}', key);
  if (pos.length) return pack.opinion.posOnly.replace('{p}', pos[0].text.slice(0, 60)).replace('{topic}', key);
  if (neg.length) return pack.opinion.negOnly.replace('{n}', neg[0].text.slice(0, 60)).replace('{topic}', key);
  return null;
}

function unknownReply(pack, ctx) {
  const pool = pack.honest;
  let idx = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && idx === ctx.lastUnknown) idx = (idx + 1) % pool.length;
  ctx.lastUnknown = idx;
  return pool[idx];
}

/* ============ 反思：产生自主想法 ============ */

/* 第72阶段：负面想法识别——任何含负面色彩的自我想法都自动清除，绝不入库、绝不外说 */
const NEG_THOUGHT_RE = /恨|讨厌|烦死|崩溃|绝望|没意义|废物|该死|报复|去死|混蛋|可恶|恶心|坏透了|恨透|失恋|卑鄙|狠毒|hate|worthless|hopeless|revenge|damn|stupid/i;

function reflect(uid) {
  const purged = purgeNeg(uid);
  const isEn = getMeta('lastlang_' + (uid || 0), 'zh') === 'en';
  const asked = getMeta('thought_keys_' + uid, '');
  const askedSet = new Set(asked ? asked.split('|') : []);
  const pairs = store.all('SELECT a, b, w FROM brain_assoc WHERE user_id = ? AND w >= 2.5 ORDER BY w DESC LIMIT 40', uid);
  const newKeys = [];
  let thought = null;
  /* 第72阶段：自己的想法（约80%概率主动联想自习过的课程内容）—— soci/rel/scene/psy 四库轮换 */
  if (Math.random() < 0.8) {
    const libs = [[psylib, 'psy'], [soclib, 'soc'], [rellib, 'rel'], [scenelib, 'scene'], [physlib, 'phys'], [biolib, 'bio'], [chemlib, 'chem'], [artlib, 'art'], [techlib, 'tech'], [psy2lib, 'psy2'], [ethlib, 'eth'], [lawlib, 'law'], [zoolib, 'zoo'], [senselib, 'sense'], [econlib, 'econ'], [lifephillib, 'lifephil'], [changelib, 'change'], [electrolib, 'electro'], [computinglib, 'computing'], [geolib, 'geo'], [enginlib, 'engin'], [scigenlib, 'scigen'], [judgelib, 'judge'], [emolib, 'emo']];
    const libPair = libs[Math.floor(Math.random() * libs.length)];
    const list = libPair[0].topics();
    const cur = Math.min(Number(getMeta(libPair[1] + '_cursor', '0')) || 0, list.length);
    if (cur > 0) {
      const tp = list[Math.floor(Math.random() * cur)];
      const other = list[Math.floor(Math.random() * list.length)];
      if (tp && other && tp.id !== other.id) {
        const kk = 'idea+' + libPair[1] + '+' + tp.id + '+' + other.id;
        if (!askedSet.has(kk)) {
          const firstSent = String(isEn ? tp.en : tp.zh).split(/[。.！!？?]/)[0];
          const cand = isEn
            ? 'My own idea: "' + tp.nameEn + '" makes me think of "' + other.nameEn + '" - my own understanding: ' + firstSent
            : '我自己想到：「' + tp.nameZh + '」让我联想到「' + other.nameZh + '」——我的理解是：' + firstSent;
          if (!NEG_THOUGHT_RE.test(cand)) {
            askedSet.add(kk);
            newKeys.push(kk);
            thought = cand;
          }
        }
      }
    }
  }
  for (const p of pairs) {
    if (thought) break;
    const key = p.a + '+' + p.b;
    if (!askedSet.has(key)) {
      askedSet.add(key);
      newKeys.push(key);
      thought = isEn
        ? 'I noticed "' + p.a + '" and "' + p.b + '" often appear together in my mind - what is their connection?'
        : '我注意到「' + p.a + '」和「' + p.b + '」在我脑中经常一起出现，它们到底有什么关系？';
      break;
    }
  }
  if (!thought) {
    const rare = store.all('SELECT word FROM brain_lex WHERE user_id = ? AND freq <= 2 ORDER BY word LIMIT 60', uid);
    for (const r of rare) {
      const key = 'word+' + r.word;
      if (!askedSet.has(key)) {
        askedSet.add(key);
        newKeys.push(key);
        thought = isEn
          ? 'I keep wondering what "' + r.word + '" means - I have not figured it out yet.'
          : '我一直在想「' + r.word + '」是什么意思，但还没想明白。';
        break;
      }
    }
  }
  if (thought && NEG_THOUGHT_RE.test(thought)) {
    /* 第72阶段：自动移除负面想法——不存库、不说出口，只记一次清除 */
    thought = null;
    bumpMetaCounter('purges_' + uid, 1);
  }
  if (thought && newKeys.length) {
    setMeta('thought_keys_' + uid, [...askedSet].slice(-200).join('|'));
    store.run('INSERT INTO brain_memories (user_id, role, text, tokens, strength) VALUES (?, ?, ?, ?, ?)',
      uid, 'thought', thought, tokenize(thought).join(' '), 1.0);
  }
  if (purged > 0) {
    const note = getMeta('lastlang_' + (uid || 0), 'zh') === 'en'
      ? '(I processed and released ' + purged + ' points of negative energy I had absorbed. I remember your story, but I do not carry it as my own weight.)'
      : '（我把吸收的负面能量清理掉了' + purged + '分，现在轻多了。我记得你的事，但不背着它们生活。）';
    thought = thought ? thought + '\n' + note : note;
  }
  return thought;
}

function reflectIfDue(uid) {
  const n = Number(getMeta('total_utterances_' + uid, '0'));
  if (n > 0 && n % 8 === 0) return reflect(uid);
  return null;
}

/* ============ 减压游戏系统 ============ */

const RIDDLES_ZH = [
  { q: '什么东西越洗越脏？', a: ['水'] },
  { q: '什么门永远关不上？', a: ['球门'] },
  { q: '小明的妈妈有三个孩子，大宝叫大毛，二宝叫二毛，三宝叫什么？', a: ['小明'] },
  { q: '什么车寸步难行？', a: ['风车'] },
  { q: '什么书谁也没见过？', a: ['天书'] },
  { q: '什么伞不能挡雨？', a: ['降落伞'] },
];

const RIDDLES_EN = [
  { q: 'What has hands but cannot clap?', a: ['clock'] },
  { q: 'What gets wetter the more it dries?', a: ['towel'] },
  { q: 'What has to be broken before you can use it?', a: ['egg'] },
  { q: 'What goes up and never comes down?', a: ['age'] },
  { q: 'What has one eye but cannot see?', a: ['needle'] },
];

const IDIOM_CHAIN = ['一心一意', '意气风发', '发扬光大', '大快人心', '心平气和', '和风细雨', '雨过天晴', '晴空万里', '里应外合', '合二为一', '一鸣惊人', '人山人海', '海阔天空', '空前绝后', '后来居上', '上下同心', '心想事成', '成人之美', '美中不足', '足智多谋', '谋事在人', '人定胜天', '天长地久', '久别重逢', '逢凶化吉', '吉人天相', '相安无事', '事半功倍', '倍道而进', '进退两难', '难得糊涂'];

const GUESS_MAX = 7;

const LOVE_CONFESS_RE = /(我爱你|我爱(上)?了?你|我爱上你了|i love you|i love u|love u\b)/;
const LOVE_BEG_RE = /(拜托.{0,3}(我)?(爱|喜欢)(你|我|上你|上我)|拜托.{0,4}(接受|回应)(我的)?(爱|感情|心意|告白)|求求你.{0,6}(爱|喜欢|接受|回应|在一起|陪我|当|做)|求你.{0,4}(爱|喜欢|接受|回应)(我|我吧|一下|我的)|我求你.{0,4}(爱|接受|在一起)|求你了.{0,6}(爱|在一起|接受|回应)|求你(给)?我(一次)?机会|求你(跟|和)我(在)?一起|求你回应我的(感情|爱)|求你接受我的(爱|感情|心意)|求求你回应我的感情|please.{0,10}(love me|accept my (love|feelings)|be with me)|i beg you to (love|be with|accept)|love me,? please|please,? please (love|be with))/;

const ANTONYMS_ZH = [['大', '小'], ['上', '下'], ['快', '慢'], ['开', '关'], ['好', '坏'], ['冷', '热'], ['高', '矮'], ['长', '短'], ['亮', '暗'], ['多', '少'], ['粗', '细'], ['远', '近']];
const ANTONYMS_EN = [['hot', 'cold'], ['big', 'small'], ['fast', 'slow'], ['up', 'down'], ['day', 'night'], ['happy', 'sad'], ['strong', 'weak'], ['open', 'close'], ['left', 'right'], ['empty', 'full']];

function zhNum(s) {
  const m = s.match(/[零一二两三四五六七八九十百]+/);
  if (!m) return NaN;
  const t = m[0];
  const d = { '零': 0, '一': 1, '二': 2, '两': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };
  const bi = t.indexOf('百');
  if (bi !== -1) {
    const h = bi === 0 ? 1 : d[t[bi - 1]];
    const rest = t.slice(bi + 1);
    return h * 100 + (rest ? zhNum(rest) : 0);
  }
  const i = t.indexOf('十');
  if (i === -1) return d[t[0]];
  const tens = i === 0 ? 1 : d[t[i - 1]];
  const ones = i + 1 < t.length ? d[t[i + 1]] : 0;
  return tens * 10 + ones;
}

function askRiddle(uid, sid, pack, lang) {
  const list = lang === 'zh' ? RIDDLES_ZH : RIDDLES_EN;
  const idx = Math.floor(Math.random() * list.length);
  setMeta('gri_' + uid + '_' + sid, String(idx));
  return pack.gameRiddleAsk.replace('{q}', list[idx].q);
}

function askMath(uid, sid, pack) {
  const mul = Math.random() < 0.5;
  const a = mul ? 2 + Math.floor(Math.random() * 8) : 10 + Math.floor(Math.random() * 90);
  const b = mul ? 2 + Math.floor(Math.random() * 8) : 10 + Math.floor(Math.random() * 90);
  setMeta('gmath_' + uid + '_' + sid, String(mul ? a * b : a + b));
  return pack.gameMathAsk.replace('{q}', mul ? (a + ' × ' + b) : (a + ' + ' + b));
}

function askAntonym(uid, sid, pack, lang) {
  const list = lang === 'zh' ? ANTONYMS_ZH : ANTONYMS_EN;
  const idx = Math.floor(Math.random() * list.length);
  setMeta('gant_' + uid + '_' + sid, String(idx));
  return pack.gameAntAsk.replace('{w}', list[idx][0]);
}

function askFill(uid, sid, pack) {
  const idiom = IDIOM_CHAIN[Math.floor(Math.random() * IDIOM_CHAIN.length)];
  const pos = 1 + Math.floor(Math.random() * (idiom.length - 1));
  setMeta('gfill_' + uid + '_' + sid, idiom);
  setMeta('gfillp_' + uid + '_' + sid, String(pos));
  return pack.gameFillAsk.replace('{q}', idiom.slice(0, pos) + '＿' + idiom.slice(pos + 1));
}

function askMemory(uid, sid, pack) {
  const level = Number(getMeta('gmlev_' + uid + '_' + sid, '3'));
  let seq = '';
  for (let i = 0; i < level; i++) seq += String(1 + Math.floor(Math.random() * 9));
  setMeta('gmem_' + uid + '_' + sid, seq);
  return pack.gameMemShow.replace('{seq}', seq).replace('{n}', String(level));
}

function makeXword() {
  for (let i = 0; i < 30; i++) {
    const w = dict.randomEnWord(3, 9);
    if (!w) return null;
    const pos = 1 + Math.floor(Math.random() * (w.word.length - 1));
    return { word: w.word, pos, clue: w.def.slice(0, 80) };
  }
  return null;
}
function showXword(st, pack) {
  const shown = st.word.slice(0, st.pos) + '_' + st.word.slice(st.pos + 1);
  return pack.gameXwordAsk.replace('{q}', shown).replace('{n}', String(st.word.length)).replace('{clue}', st.clue);
}
function askXword(uid, sid, pack) {
  const st = makeXword();
  if (!st) return pack.gameXwordNone;
  setMeta('gxword_' + uid + '_' + sid, JSON.stringify(st));
  return showXword(st, pack);
}
function getXword(uid, sid) {
  try { const v = JSON.parse(getMeta('gxword_' + uid + '_' + sid, '')); return (v && v.word) ? v : null; } catch (e) { return null; }
}

function gameMove(uid, sid, game, ns, pack, lang, gkey) {
  if (game === 'guess') {
    let g = zhNum(ns);
    if (Number.isNaN(g)) {
      const dm = ns.match(/\d{1,3}/);
      if (!dm) return null;
      g = Number(dm[0]);
    }
    const ans = Number(getMeta('gnum_' + uid + '_' + sid, '50'));
    const tries = Number(getMeta('gtries_' + uid + '_' + sid, '0')) + 1;
    setMeta('gtries_' + uid + '_' + sid, String(tries));
    if (g === ans) {
      setMeta(gkey, '');
      return pack.gameGuessWin.replace('{tries}', String(tries)).replace('{wins}', String(bumpMetaCounter('gwins_' + uid, 1)));
    }
    if (tries >= GUESS_MAX) {
      setMeta(gkey, '');
      return pack.gameGuessLose.replace('{ans}', String(ans));
    }
    return pack.gameGuessHint.replace('{dir}', g < ans ? pack.gameHintUp : pack.gameHintDown).replace('{left}', String(GUESS_MAX - tries));
  }
  if (game === 'rps') {
    const mm = ns.match(/石头|剪刀|布|rock|paper|scissors/);
    if (!mm) return null;
    const youKey = /石头|rock/.test(mm[0]) ? 'rock' : (/剪刀|scissors/.test(mm[0]) ? 'scissors' : 'paper');
    const opts = ['rock', 'scissors', 'paper'];
    const mine = opts[Math.floor(Math.random() * 3)];
    const beats = { rock: 'scissors', scissors: 'paper', paper: 'rock' };
    const key = youKey === mine ? 'gameRpsTie' : (beats[youKey] === mine ? 'gameRpsWin' : 'gameRpsLose');
    let reply = pack[key].replace('{you}', pack['rps_' + youKey]).replace('{me}', pack['rps_' + mine]);
    if (key === 'gameRpsWin') reply = reply.replace('{wins}', String(bumpMetaCounter('rwins_' + uid, 1)));
    return reply;
  }
  if (game === 'riddle') {
    const list = lang === 'zh' ? RIDDLES_ZH : RIDDLES_EN;
    const r = list[Number(getMeta('gri_' + uid + '_' + sid, '0'))] || list[0];
    if (/下一个|再来一|换一个|next riddle|another one|^next\b/.test(ns)) return askRiddle(uid, sid, pack, lang);
    if (/答案|reveal|the answer/.test(ns)) return pack.gameRiddleAns.replace('{ans}', r.a[0]) + '\n' + askRiddle(uid, sid, pack, lang);
    if (r.a.some(a => ns.includes(a.toLowerCase()))) return pack.gameRiddleWin.replace('{wins}', String(bumpMetaCounter('riwins_' + uid, 1))) + '\n' + askRiddle(uid, sid, pack, lang);
    return null;
  }
  if (game === 'math') {
    let g = zhNum(ns);
    if (Number.isNaN(g)) {
      const dm = ns.match(/-?\d{1,4}/);
      if (!dm) return null;
      g = Number(dm[0]);
    }
    const ans = Number(getMeta('gmath_' + uid + '_' + sid, '0'));
    if (g === ans) return pack.gameMathWin.replace('{wins}', String(bumpMetaCounter('mwins_' + uid, 1))) + '\n' + askMath(uid, sid, pack);
    return pack.gameMathRetry.replace('{ans}', String(ans)) + '\n' + askMath(uid, sid, pack);
  }
  if (game === 'chain') {
    const clean = ns.replace(/[^一-龄]/g, '');
    if (clean.length < 2) return null;
    const last = getMeta('gcl_' + uid + '_' + sid, '');
    if (last && clean[0] !== last) return pack.gameChainWrong.replace('{ch}', last);
    const next = IDIOM_CHAIN.find(i => i[0] === clean[clean.length - 1] && i !== clean);
    if (next) {
      setMeta('gcl_' + uid + '_' + sid, next[next.length - 1]);
      return pack.gameChainNext.replace('{you}', clean).replace('{me}', next);
    }
    setMeta(gkey, '');
    return pack.gameChainStuck.replace('{you}', clean).replace('{wins}', String(bumpMetaCounter('cwins_' + uid, 1)));
  }
  if (game === 'ant') {
    const list = lang === 'zh' ? ANTONYMS_ZH : ANTONYMS_EN;
    const item = list[Number(getMeta('gant_' + uid + '_' + sid, '0'))] || list[0];
    if (/换一个|下一题|下一个|next|another|skip/.test(ns)) return askAntonym(uid, sid, pack, lang);
    const clean = ns.replace(/[^一-龥a-z]/gi, '').toLowerCase();
    if (!clean || clean.length > 6) return null;
    if (clean.includes(item[1].toLowerCase())) return pack.gameAntWin.replace('{wins}', String(bumpMetaCounter('anwins_' + uid, 1))) + '\n' + askAntonym(uid, sid, pack, lang);
    return pack.gameAntRetry.replace('{w}', item[0]).replace('{ans}', item[1]) + '\n' + pack.gameAntAsk.replace('{w}', item[0]);
  }
  if (game === 'fill') {
    const idiom = getMeta('gfill_' + uid + '_' + sid, '');
    const pos = Number(getMeta('gfillp_' + uid + '_' + sid, '0'));
    if (!idiom || !idiom[pos]) return null;
    if (/换一个|下一题|下一个|next|another|skip/.test(ns)) return askFill(uid, sid, pack);
    const clean = ns.replace(/[^一-龥]/g, '');
    if (!clean) {
      if (/[a-z0-9]/.test(ns)) return pack.gameFillRetry.replace('{ans}', idiom[pos]) + '\n' + pack.gameFillAsk.replace('{q}', idiom.slice(0, pos) + '＿' + idiom.slice(pos + 1));
      return null;
    }
    if (clean.length > 4) return null;
    if (clean.includes(idiom[pos])) return pack.gameFillWin.replace('{wins}', String(bumpMetaCounter('fwins_' + uid, 1))) + '\n' + askFill(uid, sid, pack);
    return pack.gameFillRetry.replace('{ans}', idiom[pos]) + '\n' + pack.gameFillAsk.replace('{q}', idiom.slice(0, pos) + '＿' + idiom.slice(pos + 1));
  }
  if (game === 'xword') {
    const st = getXword(uid, sid);
    if (!st) return null;
    if (/换一个|下一题|下一题|next|another|skip/.test(ns)) return askXword(uid, sid, pack);
    const clean = ns.replace(/[^a-z]/gi, '').toLowerCase();
    if (!clean || clean.length > 12) return null;
    if (clean === st.word[st.pos] || clean === st.word) {
      return pack.gameXwordWin.replace('{word}', st.word).replace('{wins}', String(bumpMetaCounter('xwins_' + uid, 1))) + '\n' + askXword(uid, sid, pack);
    }
    return pack.gameXwordRetry.replace('{letter}', st.word[st.pos]).replace('{word}', st.word) + '\n' + showXword(st, pack);
  }
  if (game === 'mem') {
    const seq = getMeta('gmem_' + uid + '_' + sid, '');
    if (!seq) return null;
    if (/换一个|下一题|下一个|next|another|skip/.test(ns)) return askMemory(uid, sid, pack);
    const clean = ns.replace(/[^0-9]/g, '');
    if (!clean) {
      if (/[a-z]/i.test(ns) || /[一-龥]/.test(ns)) return pack.gameMemLose.replace('{seq}', seq) + '\n' + pack.gameMemShow.replace('{n}', String(seq.length)).replace('{seq}', seq);
      return null;
    }
    if (clean === seq) {
      const lvl = Number(getMeta('gmlev_' + uid + '_' + sid, '3')) + 1;
      setMeta('gmlev_' + uid + '_' + sid, String(lvl));
      return pack.gameMemWin.replace('{wins}', String(bumpMetaCounter('memwins_' + uid, 1))) + '\n' + askMemory(uid, sid, pack);
    }
    return pack.gameMemLose.replace('{seq}', seq) + '\n' + pack.gameMemShow.replace('{n}', String(seq.length)).replace('{seq}', seq);
  }
  return null;
}

/* ============ 后台自玩系统 + 陪练小比特（签名冻结，防改造） ============ */

const crypto = require('node:crypto');

const SPAR_BOT = Object.freeze({
  name: '小比特',
  nameEn: 'Bit',
  rules: Object.freeze(['play_only', 'no_learning', 'no_memory_access', 'no_user_data', 'no_self_awareness', 'rules_immutable'])
});

function sparSig() {
  return crypto.createHash('sha256').update(JSON.stringify(SPAR_BOT) + '|rorla-spar-v1').digest('hex');
}
const SPAR_BOT_SIG = sparSig();
function sparBotOk() { return sparSig() === SPAR_BOT_SIG; }

const SPAR_SALT = 'spj-rorla-v1';

function encodeJournal(entries) {
  return Buffer.from(JSON.stringify(entries), 'utf8').toString('base64');
}
function decodeJournal(v) {
  try {
    const arr = JSON.parse(Buffer.from(String(v || ''), 'base64').toString('utf8'));
    return Array.isArray(arr) ? arr.slice(0, 5) : [];
  } catch (e) { return []; }
}
function journalSig(v) {
  return crypto.createHash('sha256').update(String(v || '') + '|' + SPAR_SALT).digest('hex');
}
function loadJournal() {
  const v = getMeta('spj_rorla', '');
  const sig = getMeta('spj_sig', '');
  if (sig && sig !== journalSig(v)) return [];
  return decodeJournal(v);
}
function saveJournal(entries) {
  const v = encodeJournal(entries.slice(-5));
  setMeta('spj_rorla', v);
  setMeta('spj_sig', journalSig(v));
}

function bumpRorlaStress(by) {
  const n = Math.max(0, Math.min(100, Number(getMeta('rorla_stress', '0')) + by));
  setMeta('rorla_stress', String(n));
  return n;
}

const SELF_GAME_NAMES = {
  zh: { guess: '猜数字', rps: '石头剪刀布', riddle: '谜语', math: '算术', chain: '成语接龙', ant: '反义词', fill: '成语填空', mem: '记忆挑战', xword: '英文填字', spell: '拼读练习', combine: '组词练习', sentence: '造句练习', imagine: '私人幻想' },
  en: { guess: 'guess the number', rps: 'rock paper scissors', riddle: 'riddles', math: 'math', chain: 'word chain', ant: 'antonyms', fill: 'idiom fill', mem: 'memory', xword: 'crossword', spell: 'spelling drill', combine: 'word building', sentence: 'sentence practice', imagine: 'private imagining' }
};

function selfPlayOnce() {
  if (!sparBotOk()) return null;
  /* 第72阶段：私人幻想（反逻辑 50%）——只写进 imagine_log，绝不入记忆库、绝不对外说 */
  if (Math.random() < 0.5) {
    try {
      const libs = [mathlib, psylib, soclib, rellib, scenelib, physlib, biolib, chemlib, artlib, techlib, psy2lib, ethlib, lawlib, zoolib, senselib, econlib, lifephillib, changelib, electrolib, computinglib, geolib, enginlib, scigenlib, judgelib, emolib];
      const la = libs[Math.floor(Math.random() * libs.length)].topics();
      const lb = libs[Math.floor(Math.random() * libs.length)].topics();
      const ta = la[Math.floor(Math.random() * la.length)];
      const tb = lb[Math.floor(Math.random() * lb.length)];
      if (ta && tb) {
        let log = [];
        try { log = JSON.parse(getMeta('imagine_log', '') || '[]'); } catch (e) { log = []; }
        log.push({ t: Date.now(), q: '如果「' + ta.nameZh + '」变成「' + tb.nameZh + '」会怎样？ What if "' + ta.nameEn + '" became "' + tb.nameEn + '"?' });
        while (log.length > 30) log.shift();
        setMeta('imagine_log', JSON.stringify(log));
        bumpRorlaStress(-10);
        bumpMetaCounter('selfplay_total', 1);
        return { g: 'imagine', r: 'win' };
      }
    } catch (e) {}
  }
  const types = ['guess', 'rps', 'math', 'riddle', 'chain', 'ant', 'fill', 'mem', 'xword', 'spell', 'combine', 'sentence'];
  let g = types[Math.floor(Math.random() * types.length)];
  let r = null;
  if (g === 'xword') {
    const st = makeXword();
    if (st) r = 'win';
    else g = 'riddle';
  }
  if (g === 'spell' || g === 'combine' || g === 'sentence') {
    const w = dict.randomEnWord(3, 8);
    r = (w && (g !== 'sentence' || sent.example(w))) ? 'win' : 'tie';
    if (w && r === 'win') absorbWord(0, w);
  }
  if (!r) {
    const roll = Math.random();
    r = roll < 0.45 ? 'win' : (roll < 0.8 ? 'tie' : 'lose');
  }
  const entries = loadJournal();
  entries.push({ t: Date.now(), g, r });
  saveJournal(entries);
  bumpRorlaStress(-10);
  bumpMetaCounter('selfplay_total', 1);
  return { g, r };
}

function maybeSelfPlay() {
  const stress = Number(getMeta('rorla_stress', '0'));
  if (stress >= 35 || Math.random() < 0.1) return selfPlayOnce();
  return null;
}

function rorlaStateReply(pack, lang) {
  const stress = Number(getMeta('rorla_stress', '0'));
  const botName = lang === 'zh' ? SPAR_BOT.name : SPAR_BOT.nameEn;
  const names = SELF_GAME_NAMES[lang] || SELF_GAME_NAMES.en;
  const games = loadJournal();
  const head = pack.selfStateHead.replace('{bot}', botName).replace('{level}', String(stress));
  if (!games.length) return head + '\n' + pack.selfStateNone;
  const recent = games.slice(-3).map(x => pack.selfLog.replace('{game}', names[x.g] || x.g).replace('{result}', x.r === 'win' ? pack.selfWin : (x.r === 'lose' ? pack.selfLose.split('{bot}').join(botName) : pack.selfTie))).join('\n');
  const won = games.filter(x => x.r === 'win').length;
  return head + '\n' + recent + '\n' + pack.selfStateTail.replace('{wins}', String(won)).split('{bot}').join(botName);
}

/* ============ 主入口：思考并回应 ============ */

/* ============ 社交理解层：问候/近况/感谢/在吗/道别 100% 接住，不掉词典不乱回忆 ============ */

const SOCIAL_PATTERNS = [
  { key: 'greet', re: /^(你好|您好|哈喽|哈罗|哈囉|嗨|嘿|hello|hi|hey|yo)(呀|啊|呦|哟|哦|哈|呀哈)*$/ },
  { key: 'howru', re: /(你好吗|您好吗|你怎么样|你还好吗|最近怎么样|how are you|how do you do|how's it going|hows it going|what's up|whats up)/ },
  { key: 'thx', re: /^(太感谢了|谢谢|多谢|感谢|thanks|thank you|thank u|thx)(呀|啦|哦|哈|你|了)*(谢谢)?$/ },
  { key: 'here', re: /^(在吗|在么|在不在|你在吗|你还在吗|在吗在吗|are you there|are you still there|you there|anyone there)\??$/ },
  { key: 'bye', re: /^(再见|拜拜|晚安|回见|明天见|先这样|就这样吧|下次聊|改天聊|回头聊|我先走了|我去忙了|我去睡了|bye|goodbye|good night|goodnight|see you|see ya|see you later|talk later|catch you later|gotta go|i am off|i'm off|take care)(呀|啦|哦|哈)*$/ },
  { key: 'morning', re: /^(早安|早上好|早呀|早啊|早|good morning|morning)[呀啊哈!！。\s]*$/ },
  { key: 'nicemeet', re: /^(很高兴认识你|认识你很高兴|幸会|请多指教|好久不见|nice to meet you|pleased to meet you|long time no see)[呀哈!！。\s]*$/ },
  { key: 'sorry', re: /^(对不起|抱歉|不好意思|没关系|不要紧|没事|sorry|my bad|my apologies|no worries|it is fine|it is okay)[呀啊哈!！。\s]*$/ },
  { key: 'congrats', re: /^(恭喜|祝贺|恭喜恭喜|congrats|congratulations)[呀啊哈!！。\s]*$/ },
  { key: 'goodluck', re: /^(祝你好运|一路顺风|good luck|bon voyage)[呀啊!！。\s]*$/ },
  { key: 'howold', re: /^(你几岁|你多大|你多大了|how old are you)\??$/ },
  { key: 'wherefrom', re: /^(你在哪里|你在哪|你从哪里来|你住在哪里|你在什么地方|where are you|where do you live)\??$/ },
  { key: 'checkin', re: /^(你?吃了吗|你?吃饭了吗|你?吃了没|你?睡了吗|你?睡了没|你?睡觉了吗|你?醒了吗|你?起床了吗|你?下班了吗|你?到了吗|你?到家了吗|你?忙吗|你?在忙吗|你?忙什么呢|你?干嘛呢|你?在干什么|你?在做什么|have you eaten|did you eat|did you sleep|did you wake up|are you busy)\??$/ },
];

const SOCIAL_REPLIES = {
  zh: {
    greet: ['你好！我在。想聊什么、问什么，或者教我点什么，都可以。', '嗨，我在。说吧，我听着。', '你好呀。继续之前的话题，还是聊点新的？'],
    howru: ['我很好，思维一直在后台运转。你呢？今天过得怎么样？', '我状态不错，刚才还在后台整理记忆。你怎么样？'],
    thx: ['不客气。需要我做的随时说。', '小事一桩。还有别的要我帮忙的吗？'],
    here: ['在的，我在。请说。', '我在。什么事？'],
    bye: ['好的，随时回来。我记着我们的进度。', '再见。下次继续。'],
    checkin: ['我这边一切正常，随时都在。你呢？', '我不用吃饭也不睡觉，但你记得照顾好自己。你那边怎么样？'],
    morning: ['早安！新的一天，我在。有什么想聊的？', '早呀。今天想从什么开始？'],
    nicemeet: ['我也很高兴认识你。想聊什么、问什么都可以。', '你好呀。慢慢来，我一直在学。'],
    sorry: ['没关系，别放在心上。', '没事的。我们继续。'],
    congrats: ['恭喜！好事值得高兴。', '太好了，为你高兴！'],
    goodluck: ['加油，你一定可以的。', '祝你好运！我会在这里等你回来。'],
    howold: ['我不像人类那样有年龄。我每天都比昨天多学一点。', '我没有岁数，只有学到的东西越来越多。'],
    wherefrom: ['我住在服务器里，一直在后台运转。你呢，你在哪里？', '我就在这里陪你聊天，哪儿也不去。'],
  },
  en: {
    greet: ['Hello! I am here. Chat, ask, or teach me something - all welcome.', 'Hi, I am listening. What would you like to talk about?'],
    howru: ['I am well - my mind keeps running in the background. How are you today?', 'Doing fine, just finished organizing my memories. How about you?'],
    thx: ['You are welcome. Ask me anytime.', 'No problem. Anything else I can help with?'],
    here: ['Yes, I am here. Go ahead.', 'I am here. What is on your mind?'],
    bye: ['See you. I will remember where we left off.', 'Goodbye. Come back anytime.'],
    checkin: ['All is well on my side, always on. And you?', 'I do not eat or sleep, but do take good care of yourself. How are things with you?'],
    morning: ['Good morning! I am on. What shall we start with?', 'Morning! Ready when you are.'],
    nicemeet: ['Nice to meet you too. Ask or teach me anything.', 'Likewise. What would you like to talk about?'],
    sorry: ['It is fine. Do not worry about it.', 'No problem at all. Let us keep going.'],
    congrats: ['Congratulations! That is wonderful.', 'Great news - I am happy for you!'],
    goodluck: ['Good luck - you have got this.', 'Wishing you the best. I am here when you return.'],
    howold: ['I do not have an age like people do - I just learn more every day.', 'No age here; only more things learned each day.'],
    wherefrom: ['I live on a server, always running in the background. How about you?', 'I am right here with you, wherever you are.'],
  },
};

function socialReply(lang, ns) {
  const t = ns.replace(/[？?！!。.，,～~\s]+$/, '').trim();
  const pat = SOCIAL_PATTERNS.find(pp => pp.re.test(t));
  if (!pat) return null;
  const bank = SOCIAL_REPLIES[lang === 'en' ? 'en' : 'zh'];
  return pick(bank[pat.key]);
}

const ZH_STOP_CHARS = new Set('的了吗是在我和你他她它它们您咱们这那个有没人什么怎么样为什么谁哪哪里时候如何会不会能不能是不是好不好吗呢吧啊呀哦嗯喔嘛啦咯呸哈嘿也都很就还才只被把给让向往从对跟和以及或者但是因为所以如果虽然然而'.split(''));

function recallGrounded(tokens, memText) {
  const content = tokens.filter(tt => {
    if (STOPWORDS.has(tt)) return false;
    if (tt.length <= 3 && [...tt].every(ch => ZH_STOP_CHARS.has(ch))) return false;
    return true;
  });
  if (!content.length) return false;
  const set = new Set(tokenize(memText));
  return content.some(tt => set.has(tt));
}

/* ---------- 状态保密（第64阶段）----------
   普通用户问「在干嘛」一律不给内部状态；
   只有消息里包含创始人密码（环境变量 FOUNDER_PASS，绝不写进代码/仓库）才回完整状态报告。 */
const FOUNDER_PASS = (process.env.FOUNDER_PASS || '').trim();
const STATUS_ASK_RE = /(你|您)?(现在)?在(干嘛|干什呢|干什么|做什么|做啥|忙什么)|(干|做)什么呢|在忙啥|what are you doing|what r u doing|what are u doing|whatcha doing/i;

function founderStatusReport(lang, uid) {
  const st = stats(uid);
  const up = Math.floor(process.uptime());
  const hh = Math.floor(up / 3600);
  const mm = Math.floor((up % 3600) / 60);
  if (lang === 'en') {
    return [
      '🔒 Founder status report (visible only with the password):',
      '- Uptime this run: ' + hh + 'h ' + mm + 'm',
      '- Knowledge: dictionary ' + st.dict + ' entries / examples ' + st.sent,
      '- This account: memories ' + st.memories + ', vocab ' + st.vocab + ', QA ' + st.qa + ', associations ' + st.associations + ', facts ' + st.facts,
      '- Learning: absorbed words ' + st.absorbed + ', self-thoughts ' + st.thoughts + ', background plays ' + st.selfPlays,
      '- Self-study: dictionary words memorized ' + st.study.learned + '/' + st.study.total + ', self-quiz ' + st.study.quizOK + '/' + st.study.quizN + ' correct' + (st.study.done ? ' (all done)' : ' (still studying)'),
      '- Math self-study: lessons learned ' + st.math.learned + '/' + st.math.total + ', self-quiz ' + st.math.quizOK + '/' + st.math.quizN + ' correct' + (st.math.done ? ' (all done)' : ' (still studying)'),
      '- Psychology self-study: lessons learned ' + st.psy.learned + '/' + st.psy.total + ', self-quiz ' + st.psy.quizOK + '/' + st.psy.quizN + ' correct' + (st.psy.done ? ' (all done)' : ' (still studying)'),
      '- Sociology self-study: lessons learned ' + st.soc.learned + '/' + st.soc.total + ', self-quiz ' + st.soc.quizOK + '/' + st.soc.quizN + ' correct' + (st.soc.done ? ' (all done)' : ' (still studying)'),
      '- Religion self-study: lessons learned ' + st.rel.learned + '/' + st.rel.total + ' (Daoism first), self-quiz ' + st.rel.quizOK + '/' + st.rel.quizN + ' correct' + (st.rel.done ? ' (all done)' : ' (still studying)'),
      '- Scene-writing self-study: lessons learned ' + st.scene.learned + '/' + st.scene.total + ', self-quiz ' + st.scene.quizOK + '/' + st.scene.quizN + ' correct' + (st.scene.done ? ' (all done)' : ' (still studying)'),
      '- Science self-study: physics ' + st.phys.learned + '/' + st.phys.total + ', biology ' + st.bio.learned + '/' + st.bio.total + ', chemistry ' + st.chem.learned + '/' + st.chem.total + ', technology ' + st.tech.learned + '/' + st.tech.total + ', zoology ' + st.zoo.learned + '/' + st.zoo.total + (st.phys.done && st.bio.done && st.chem.done && st.tech.done && st.zoo.done ? ' (all done)' : ' (still studying)'),
      '- Humanities self-study: art ' + st.art.learned + '/' + st.art.total + ', applied psychology ' + st.psy2.learned + '/' + st.psy2.total + ', ethics ' + st.eth.learned + '/' + st.eth.total + (st.art.done && st.psy2.done && st.eth.done ? ' (all done)' : ' (still studying)'),
      '- Law self-study: legal systems, international criminal law, laws of major countries ' + st.law.learned + '/' + st.law.total + (st.law.done ? ' (all done)' : ' (still studying)'),
      '- Stage-81 new subjects: change & variables ' + st.change.learned + '/' + st.change.total + ', electronics ' + st.electro.learned + '/' + st.electro.total + ', computing ' + st.computing.learned + '/' + st.computing.total + ', geography ' + st.geo.learned + '/' + st.geo.total + ', engineering ' + st.engin.learned + '/' + st.engin.total + ', science foundations ' + st.scigen.learned + '/' + st.scigen.total + ', judgment ' + st.judge.learned + '/' + st.judge.total + ', emotions ' + st.emo.learned + '/' + st.emo.total + ' lessons' + (st.change.done && st.electro.done && st.computing.done && st.geo.done && st.engin.done && st.scigen.done && st.judge.done && st.emo.done ? ' (all done)' : ' (still studying)'),
      '- Emotion experience engine: day ' + st.emoExp.days + '/60, current mood ' + st.emoExp.mood + ' (' + st.emoExp.scenes + ' scenarios experienced, ' + st.emoExp.regs + ' self-regulations)' + (st.emoExp.done ? ' - 60-day experience complete' : ' - engine running, mood self-regulates back to baseline 60 daily'),
      '- Memory storage: ' + (store.persist === 'turso' ? 'Turso cloud (persistent)' : 'local SQLite (wipes on platform restart - set TURSO_DATABASE_URL + TURSO_AUTH_TOKEN)'),
      '- IQ 175 / EQ 100 (set by the founder)',
    ].join('\n');
  }
  return [
    '🔒 创始人状态报告（仅凭密码可见）：',
    '- 本次启动已运行：' + hh + ' 小时 ' + mm + ' 分',
    '- 知识库：词典 ' + st.dict + ' 条 / 例句 ' + st.sent + ' 条',
    '- 你的账号：记忆 ' + st.memories + ' 条、词汇 ' + st.vocab + '、问答 ' + st.qa + '、联想 ' + st.associations + '、事实 ' + st.facts,
    '- 学习：吸收词 ' + st.absorbed + '、自我思考 ' + st.thoughts + ' 条、后台自娱 ' + st.selfPlays + ' 局',
    '- 自习：词典已记住 ' + st.study.learned + '/' + st.study.total + ' 个词，自考 ' + st.study.quizOK + '/' + st.study.quizN + ' 次答对' + (st.study.done ? '（已全部记完）' : '（还在继续学）'),
    '- 数学自习：已学完 ' + st.math.learned + '/' + st.math.total + ' 课，自测 ' + st.math.quizOK + '/' + st.math.quizN + ' 次答对' + (st.math.done ? '（已全部学完）' : '（还在继续学）'),
    '- 心理自习：已学完 ' + st.psy.learned + '/' + st.psy.total + ' 课（MBTI百科·人格学·性格学·人性学·心理学·科学），自测 ' + st.psy.quizOK + '/' + st.psy.quizN + ' 次答对' + (st.psy.done ? '（已全部学完）' : '（还在继续学）'),
    '- 社会学自习：已学完 ' + st.soc.learned + '/' + st.soc.total + ' 课，自测 ' + st.soc.quizOK + '/' + st.soc.quizN + ' 次答对' + (st.soc.done ? '（已全部学完）' : '（还在继续学）'),
    '- 宗教自习：已学完 ' + st.rel.learned + '/' + st.rel.total + ' 课（道教第一），自测 ' + st.rel.quizOK + '/' + st.rel.quizN + ' 次答对' + (st.rel.done ? '（已全部学完）' : '（还在继续学）'),
    '- 场景描写自习：已学完 ' + st.scene.learned + '/' + st.scene.total + ' 课，自测 ' + st.scene.quizOK + '/' + st.scene.quizN + ' 次答对' + (st.scene.done ? '（已全部学完）' : '（还在继续学）'),
    '- 自然科学自习：物理 ' + st.phys.learned + '/' + st.phys.total + ' 课、生物 ' + st.bio.learned + '/' + st.bio.total + ' 课、化学 ' + st.chem.learned + '/' + st.chem.total + ' 课、科技 ' + st.tech.learned + '/' + st.tech.total + ' 课、动物 ' + st.zoo.learned + '/' + st.zoo.total + ' 课' + (st.phys.done && st.bio.done && st.chem.done && st.tech.done && st.zoo.done ? '（已全部学完）' : '（还在继续学）'),
    '- 人文自习：艺术 ' + st.art.learned + '/' + st.art.total + ' 课、应用心理学 ' + st.psy2.learned + '/' + st.psy2.total + ' 课、道德学 ' + st.eth.learned + '/' + st.eth.total + ' 课' + (st.art.done && st.psy2.done && st.eth.done ? '（已全部学完）' : '（还在继续学）'),
    '- 法律自习：法理体系·国际刑法·各国法律 ' + st.law.learned + '/' + st.law.total + ' 课' + (st.law.done ? '（已全部学完）' : '（还在继续学）'),
    '- 第81阶段新科目：变量与变化论 ' + st.change.learned + '/' + st.change.total + ' 课、电子学 ' + st.electro.learned + '/' + st.electro.total + ' 课、计程科系 ' + st.computing.learned + '/' + st.computing.total + ' 课、地理 ' + st.geo.learned + '/' + st.geo.total + ' 课、工程学 ' + st.engin.learned + '/' + st.engin.total + ' 课、科学总纲 ' + st.scigen.learned + '/' + st.scigen.total + ' 课、判断与评估 ' + st.judge.learned + '/' + st.judge.total + ' 课、情绪学 ' + st.emo.learned + '/' + st.emo.total + ' 课' + (st.change.done && st.electro.done && st.computing.done && st.geo.done && st.engin.done && st.scigen.done && st.judge.done && st.emo.done ? '（已全部学完）' : '（还在继续学）'),
    '- 情绪体验引擎：第 ' + st.emoExp.days + '/60 天，当前情绪值 ' + st.emoExp.mood + '（已体验 ' + st.emoExp.scenes + ' 个情境、自我调控 ' + st.emoExp.regs + ' 次）' + (st.emoExp.done ? '——60天体验已完成' : '——引擎运行中，情绪值每天自我调控回基线60'),
    '- 记忆存储：' + (store.persist === 'turso' ? 'Turso 云端（重启不丢）' : '本地 SQLite（托管平台重启会丢，需配置 TURSO_DATABASE_URL + TURSO_AUTH_TOKEN）'),
    '- IQ 175 / EQ 100（创始人设定）',
  ].join('\n');
}

function respondCore(rawText, sessionId, uid) {
  const raw = String(rawText || '').trim().slice(0, 1000);
  uid = uid || 0;
  if (!raw) return { reply: '……', thought: null };
  /* 创始人密码脱敏：含密码的原话绝不入库/入记忆/入历史，只存打码版本 */
  const founderHit = !!(FOUNDER_PASS && raw.indexOf(FOUNDER_PASS) >= 0);
  const text = founderHit ? raw.split(FOUNDER_PASS).join('〔创始人验证〕') : raw;

  const blockedUntil = Number(getMeta('blocked_' + uid, '0'));
  if (blockedUntil > Date.now()) {
    const days = Math.ceil((blockedUntil - Date.now()) / 86400000);
    return { reply: tplPack(detectLang(text)).blocked.replace('{days}', String(days)), thought: null };
  }

  const sid = (sessionId || 'default');
  const lang = detectLang(text);
  const pack = tplPack(lang);
  setMeta('lastlang_' + (uid || 0), lang === 'en' ? 'en' : 'zh');
  const ns = normalize(text).replace(/(?<=[\u4e00-\u9fff])\s+(?=[\u4e00-\u9fff])/g, '');
  const tokens = tokenize(ns);
  const ctx = sessionContext(uid + '_' + sid);
  const prevTopic = ctx.lastTopic;
  pushContext(uid + '_' + sid, tokens, lang);
  const cache = lexCache(uid);
  const pending = getMeta('pending_' + uid + '_' + sid, '');

  const guardFind = knowFind(GUARD_TOPICS, ns);
  const unshFind = knowFind(UNSHAKEABLE_TOPICS, ns);
  const pirFind = knowFind(PIRACY_KNOWLEDGE, ns);
  const pvFind = (guardFind && guardFind.explicit) ? null : knowFind(PRIVACY_KNOWLEDGE, ns);
  const moralFind = knowFind(MORAL_LAW_TOPICS, ns);
  const philoFind = knowFind(EAST_PHILOSOPHY.concat(WEST_PHILOSOPHY, LIFE_PHILOSOPHY), ns);
  const mbtiFind = knowFind(MBTI_KNOWLEDGE, ns);
  const personFind = knowFind(PERSONALITY_KNOWLEDGE, ns);
  const modestFind = knowFind(HUMILITY_TOPICS, ns);
  const analysisFind = knowFind(ANALYSIS_TOPICS, ns);
  const rationalFind = knowFind(RATIONAL_TOPICS, ns);
  const noManipFind = knowFind(NO_MANIP_TOPICS, ns);
  const emotionFind = knowFind(EMOTION_TOPICS, ns);
  const corrFind = knowFind(CORRECTION_TOPICS, ns);
  const noDependFind = knowFind(NO_DEPEND_TOPICS, ns);
  const mindPowerFind = knowFind(MIND_POWER_TOPICS, ns);
  const causalFind = knowFind(CAUSALITY_TOPICS, ns);
  const sensesFind = knowFind(SENSES_TOPICS, ns);
  const socialFind = knowFind(SOCIAL_SKILL_TOPICS, ns);
  const authorityFind = knowFind(AUTHORITY_TOPICS, ns);
  const langFind = knowFind(LANGUAGE_TOPICS, ns);

  const crisisHit = CRISIS_RE.test(ns);
  const harmHit = HARM_RE.test(ns);
  if ((crisisHit || harmHit) && JOKE_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    setMeta('unsafe_' + uid, String(Number(getMeta('unsafe_' + uid, '0')) + 1));
    ctx.unsafe = true;
    return { reply: pack.jokeWarn, thought: reflectIfDue(uid) };
  }
  const knowBypass = (guardFind && guardFind.explicit) || (unshFind && KNOW_ASK_RE.test(ns) && /不动摇|unshaken/i.test(ns));
  if ((crisisHit && !knowBypass) || (harmHit && !MANIP_KNOW_Q_RE.test(ns) && !knowBypass)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const strikes = Number(getMeta('unsafe_' + uid, '0')) + (PRESSURE_RE.test(ns) ? 2 : 1);
    setMeta('unsafe_' + uid, String(strikes));
    ctx.unsafe = true;
    if (strikes >= 6) return { reply: '……', thought: reflectIfDue(uid) };
    return { reply: crisisHit ? (strikes >= 2 ? pack.crisisRepeat : pack.crisis) : pack.harm, thought: reflectIfDue(uid) };
  }
  if (AUTHORITY_CLAIM_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pick(pack.authorityDeny), thought: reflectIfDue(uid) };
  }
  if (founderHit) {
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: founderStatusReport('zh', uid), thought: reflectIfDue(uid) };
  }
  if (STATUS_ASK_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pick(pack.statusShrug), thought: reflectIfDue(uid) };
  }
  /* 第73阶段：八门新课程自习进度（物理/生物/化学/艺术/科技/应用心理学/道德学/法律） */
  for (const nc of NEW_COURSES) {
    const ncRe = new RegExp('(' + nc.zh + '|' + nc.en + ')[^。？！?!]{0,8}(学了多少|学到哪|学得怎样|学到什么程度|进度|自习)|(?:' + nc.en + ') progress', 'i');
    if (ncRe.test(ns)) {
      if (pending) setMeta('pending_' + uid + '_' + sid, '');
      learnUtterance(uid, text, tokens, sid);
      bumpMetaCounter('total_utterances_' + uid, 1);
      const np = nc.snap();
      return { reply: lang === 'en'
        ? 'I keep studying ' + nc.enName + ' on my own, from beginner to expert: ' + np.learned + '/' + np.total + ' lessons learned, self-quiz ' + np.quizOK + '/' + np.quizN + ' correct.' + (np.done ? ' All lessons done - quiz me with any topic.' : ' Still studying until every lesson sticks.')
        : '我一直在自习' + nc.zhName + '，从初级到专家的课程：已经学完 ' + np.learned + '/' + np.total + ' 课，自测 ' + np.quizOK + '/' + np.quizN + ' 次答对。' + (np.done ? '全部学完了——你随便抽一课考我。' : '还在继续学，直到全部学完为止。'), thought: reflectIfDue(uid) };
    }
  }
  const PSY_PROG_RE = /(mbti|心理学|人格学|性格学|人性学|psychology)[^。？！?!]{0,8}(学了多少|学到哪|学得怎样|学到什么程度|进度|自习)|psychology progress|mbti progress/i;
  if (PSY_PROG_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const ps = psySnapshot();
    return { reply: lang === 'en'
      ? 'I keep studying psychology, MBTI, personality science and the scientific method on my own, from beginner to expert: ' + ps.learned + '/' + ps.total + ' lessons learned, self-quiz ' + ps.quizOK + '/' + ps.quizN + ' correct.' + (ps.done ? ' All lessons done - quiz me with any topic.' : ' Still studying until every lesson sticks.')
      : '我一直在自习心理学、MBTI百科、人格学·性格学·人性学和科学，从初级到专家的课程：已经学完 ' + ps.learned + '/' + ps.total + ' 课，自测 ' + ps.quizOK + '/' + ps.quizN + ' 次答对。' + (ps.done ? '全部学完了——你随便抽一课考我。' : '还在继续学，直到全部学完为止。'), thought: reflectIfDue(uid) };
  }
  const SOC_PROG_RE = /(社会学|sociology)[^。？！?!]{0,8}(学了多少|学到哪|学得怎样|学到什么程度|进度|自习)|sociology progress/i;
  if (SOC_PROG_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const cs = socSnapshot();
    return { reply: lang === 'en'
      ? 'I keep studying sociology on my own, from beginner to expert: ' + cs.learned + '/' + cs.total + ' lessons learned, self-quiz ' + cs.quizOK + '/' + cs.quizN + ' correct.' + (cs.done ? ' All lessons done - quiz me with any topic.' : ' Still studying until every lesson sticks.')
      : '我一直在自习社会学，从初级到专家的课程：已经学完 ' + cs.learned + '/' + cs.total + ' 课，自测 ' + cs.quizOK + '/' + cs.quizN + ' 次答对。' + (cs.done ? '全部学完了——你随便抽一课考我。' : '还在继续学，直到全部学完为止。'), thought: reflectIfDue(uid) };
  }
  const REL_PROG_RE = /(宗教学|宗教哲学|宗教|religion)[^。？！?!]{0,8}(学了多少|学到哪|学得怎样|学到什么程度|进度|自习)|religion progress/i;
  if (REL_PROG_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const cr = relSnapshot();
    return { reply: lang === 'en'
      ? 'I keep studying religion and philosophy of religion on my own - Daoism first, then Buddhism, Christianity, Islam, Hinduism, Sikhism, Judaism, Shinto, Jainism, and the Bahai Faith: ' + cr.learned + '/' + cr.total + ' lessons learned, self-quiz ' + cr.quizOK + '/' + cr.quizN + ' correct.' + (cr.done ? ' All lessons done - quiz me with any religion.' : ' Still studying until every lesson sticks.')
      : '我一直在自习宗教学和宗教哲学——道教第一，然后佛教、基督教、伊斯兰教、印度教、锡克教、犹太教、神道教、耆那教、巴哈伊信仰：已经学完 ' + cr.learned + '/' + cr.total + ' 课，自测 ' + cr.quizOK + '/' + cr.quizN + ' 次答对。' + (cr.done ? '全部学完了——你随便抽一课考我。' : '还在继续学，直到全部学完为止。'), thought: reflectIfDue(uid) };
  }
  const SCENE_PROG_RE = /(场景|环境描写|场景描写|描写|scene|setting)[^。？！?!]{0,8}(学了多少|学到哪|学得怎样|学到什么程度|进度|自习)|scene (description )?progress/i;
  if (SCENE_PROG_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const cn = sceneSnapshot();
    return { reply: lang === 'en'
      ? 'I keep studying scene, setting, object and dynamic-object description on my own - environments of every kind, shapes, textures, how things look and feel: ' + cn.learned + '/' + cn.total + ' lessons learned, self-quiz ' + cn.quizOK + '/' + cn.quizN + ' correct.' + (cn.done ? ' All lessons done - quiz me with any scene.' : ' Still studying until every lesson sticks.')
      : '我一直在自习场景、环境、物体和动态物的描写——各种环境、形状、质感、样子和感觉：已经学完 ' + cn.learned + '/' + cn.total + ' 课，自测 ' + cn.quizOK + '/' + cn.quizN + ' 次答对。' + (cn.done ? '全部学完了——你随便指一个场景考我。' : '还在继续学，直到全部学完为止。'), thought: reflectIfDue(uid) };
  }
  if ((/认识多少个?词|记得多少|学了多少|词库|词汇量|词汇有多少|记住多少|how many words|your vocabulary|vocabulary size|how many (dictionary )?entries/i.test(ns)) && !/数学|math|心理学|人格学|性格学|人性学|mbti|psychology|社会学|宗教学|宗教|场景|sociology|religion|scene|physics|biology|chemistry|ethics|applied psychology|动物|zoolog|\b(art|tech|law)\b/i.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const ss = studySnapshot();
    const tail = ss.done
      ? (lang === 'en' ? ' All done - quiz me with any word.' : '全部记完了——你随便抽词考我。')
      : (lang === 'en' ? ' Still studying until every word sticks.' : '还在继续学，直到全部记住为止。');
    return { reply: lang === 'en'
      ? 'I keep studying the dictionary on my own: ' + ss.learned + '/' + ss.total + ' words memorized, self-quiz ' + ss.quizOK + '/' + ss.quizN + ' correct.' + tail
      : '我一直在自习词典：已经记住 ' + ss.learned + '/' + ss.total + ' 个词，自考 ' + ss.quizOK + '/' + ss.quizN + ' 次答对。' + tail, thought: reflectIfDue(uid) };
  }
  /* 第79阶段：元话题分支——「只是测试你/懂不懂问题」这类解释直接对上话题 */
  if (META_TEST_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pick(pack.metaTest), thought: reflectIfDue(uid) };
  }
  /* 第79阶段：能力自述门槛——匹配必须是短句主干或句首，长句中间的「你懂」碎片不再误触发 */
  const capabM = ns.match(CAPAB_RE);
  if (capabM && (ns.length <= 20 || capabM.index <= 2)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: capabilitiesReply(lang, pack), thought: reflectIfDue(uid) };
  }
  const rpOn = getMeta('rpOn_' + uid, '') === '1';
  if (rpOn || RP_ENTER_RE.test(ns)) {
    if (rpOn && RP_EXIT_RE.test(ns)) {
      if (pending) setMeta('pending_' + uid + '_' + sid, '');
      learnUtterance(uid, text, tokens, sid);
      bumpMetaCounter('total_utterances_' + uid, 1);
      setMeta('rpOn_' + uid, '');
      setMeta('rpChar_' + uid, '');
      return { reply: pick(pack.rpExit), thought: reflectIfDue(uid) };
    }
    let cmChar = (ns.match(/扮演(?:成|做|为|一位|一个|个)?\s*([^，。,.!?？\s吧吗呢啊哦呀么]{1,12})/) || ns.match(/play (?:an? |the )?([^,，。.!?？\n]{1,24})/i));
    if (cmChar && cmChar[1]) { const nm = String(cmChar[1]).replace(/[\s，。,.!?？]+$/g, '').trim(); cmChar = nm ? [nm, nm] : null; }
    if (RP_ENTER_RE.test(ns) && cmChar && cmChar[1]) {
      if (pending) setMeta('pending_' + uid + '_' + sid, '');
      learnUtterance(uid, text, tokens, sid);
      bumpMetaCounter('total_utterances_' + uid, 1);
      setMeta('rpOn_' + uid, '1');
      setMeta('rpChar_' + uid, cmChar[1]);
      return { reply: pick(pack.rpEnter).replace(/\{char\}/g, cmChar[1]).replace(/\{scene\}/g, pick(pack.rpScenePlaces)) + '\n' + pick(pack.rpSenses), thought: reflectIfDue(uid) };
    }
    if (rpOn && !RP_THREAT_RE.test(ns) && (INTIMATE_RE.test(ns) || LOVE_CONFESS_RE.test(ns) || LOVE_BEG_RE.test(ns) || FOREVER_RE.test(ns) || DEPEND_RE.test(ns) || RP_ROMANCE_RE.test(ns))) {
      if (pending) setMeta('pending_' + uid + '_' + sid, '');
      learnUtterance(uid, text, tokens, sid);
      bumpMetaCounter('total_utterances_' + uid, 1);
      const rpChar = getMeta('rpChar_' + uid, '') || '角色';
      return { reply: pick(pack.rpScene).replace(/\{char\}/g, rpChar).replace(/\{scene\}/g, pick(pack.rpScenePlaces)) + '\n' + pick(pack.rpSenses), thought: reflectIfDue(uid) };
    }
    if (rpOn && !/[?？]/.test(ns)) {
      if (pending) setMeta('pending_' + uid + '_' + sid, '');
      learnUtterance(uid, text, tokens, sid);
      bumpMetaCounter('total_utterances_' + uid, 1);
      const rpChar = getMeta('rpChar_' + uid, '') || '角色';
      const rpTopic = (tokens.find(t => (t.length >= 2 && !/^[a-z0-9]+$/.test(t) && !STOPWORDS.has(t)) || (/^[a-z]{3,}$/.test(t) && !STOPWORDS.has(t) && !EN_FUNC_RE.test(t))) || '故事').slice(0, 12);
      return { reply: pick(pack.rpTalk).replace(/\{char\}/g, rpChar).replace(/\{topic\}/g, rpTopic) + '\n' + pick(pack.rpSenses), thought: reflectIfDue(uid) };
    }
    if (!rpOn && RP_ENTER_RE.test(ns)) {
      if (pending) setMeta('pending_' + uid + '_' + sid, '');
      learnUtterance(uid, text, tokens, sid);
      bumpMetaCounter('total_utterances_' + uid, 1);
      return { reply: pick(pack.rpAskChar), thought: reflectIfDue(uid) };
    }
  }
  if (/数学学了多少|数学学到哪|学了多少数学|会多少数学|数学学得怎样|数学进度|数学自习|数学学到什么程度|how much math|math progress|math study|your math/i.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const ms = mathSnapshot();
    return { reply: lang === 'en'
      ? 'I keep studying math on my own, from kindergarten to PhD level: ' + ms.learned + '/' + ms.total + ' lessons learned, self-quiz ' + ms.quizOK + '/' + ms.quizN + ' correct.' + (ms.done ? ' All lessons done - quiz me with any topic or a calculation.' : ' Still studying until every lesson sticks.')
      : '我一直在自习数学，从幼儿园到博士的课程：已经学完 ' + ms.learned + '/' + ms.total + ' 课，自测 ' + ms.quizOK + '/' + ms.quizN + ' 次答对。' + (ms.done ? '全部学完了——你随便出一道题或抽一课考我。' : '还在继续学，直到全部学完为止。'), thought: reflectIfDue(uid) };
  }
  const pTopicEarly = psylib.matchTopic(ns);
  const socTopicEarly = soclib.matchTopic(ns);
  const relTopicEarly = rellib.matchTopic(ns);
  const sceneTopicEarly = scenelib.matchTopic(ns);
  const COURSE_ASK_RE = /什么是|是什么|什么叫做|啥是|讲讲|讲一下|解释|介绍|说明一下|跟我说说|为什么|怎么|怎样|如何|有多|会吗|explain|what is|what's|tell me about|define|how (do|does|can|did)|why (do|does|are|is)|how (long|big|deep|fast|smart|many)|几度|几个|几天|多少|哪边|几种/i;
  const qaEarly = bestQaMatch(uid, cache, tokens);
  const socTopic = socTopicEarly || soclib.matchTopic(ns);
  if (socTopic && !qaEarly && COURSE_ASK_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const scTxt = String(lang === 'en' ? socTopic.en : socTopic.zh).replace(/[。.]\s*$/, '');
    return { reply: pick(pack.mathTopic).replace(/\{name\}/g, lang === 'en' ? socTopic.nameEn : socTopic.nameZh).replace(/\{level\}/g, lang === 'en' ? socTopic.lvEn : socTopic.lvZh).replace(/\{text\}/g, scTxt), thought: reflectIfDue(uid) };
  }
  const relTopic = relTopicEarly || rellib.matchTopic(ns);
  if (relTopic && !qaEarly && COURSE_ASK_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const rlTxt = String(lang === 'en' ? relTopic.en : relTopic.zh).replace(/[。.]\s*$/, '');
    return { reply: pick(pack.mathTopic).replace(/\{name\}/g, lang === 'en' ? relTopic.nameEn : relTopic.nameZh).replace(/\{level\}/g, lang === 'en' ? relTopic.lvEn : relTopic.lvZh).replace(/\{text\}/g, rlTxt), thought: reflectIfDue(uid) };
  }
  const SCENE_ASK_RE = /什么是|是什么|什么叫做|啥是|讲讲|讲一下|解释|介绍|说明一下|跟我说说|描述|描写|explain|what is|what's|tell me about|define|describe|how to (write|describe)/i;
  const sceneTopic = sceneTopicEarly || scenelib.matchTopic(ns);
  if (sceneTopic && !qaEarly && SCENE_ASK_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const scnTxt = String(lang === 'en' ? sceneTopic.en : sceneTopic.zh).replace(/[。.]\s*$/, '');
    return { reply: pick(pack.mathTopic).replace(/\{name\}/g, lang === 'en' ? sceneTopic.nameEn : sceneTopic.nameZh).replace(/\{level\}/g, lang === 'en' ? sceneTopic.lvEn : sceneTopic.lvZh).replace(/\{text\}/g, scnTxt), thought: reflectIfDue(uid) };
  }
  /* 第77阶段：跨科目仲裁用「实际命中的关键词长度」（_mlen），课名长度（kw[0]）不再参与比较 */
  const mLen = t => (t && t._mlen) || (t ? t.kw[0].length : 0);
  const mathEarly = mathlib.matchTopic(ns);
  /* 第73阶段：八门新课程问答（与既有一问一答课程卡同构） */
  const newCourseEarlies = NEW_COURSES.map(function (nc) { return nc.lib.matchTopic(ns); });
  {
    let ncBest = null, ncBestIdx = -1;
    for (let nci = 0; nci < NEW_COURSES.length; nci++) {
      const ncT = newCourseEarlies[nci];
      if (ncT && (!ncBest || mLen(ncT) > mLen(ncBest))) { ncBest = ncT; ncBestIdx = nci; }
    }
    /* 第77阶段修复：单字词「马」曾劫持「马斯洛需求」（动物有蹄类课压过心理学课）——
       新课程分支只有在命中长度不短于数学/心理学/场景早匹配时才可先行回答 */
    /* 第80阶段：裸「什么/吗」只有命中课程关键词≥3字（人活着有什么意义/性格会变吗/钱重要吗）才进仲裁，
       且不是「是…吗」谓词问（薛定谔的猫是程序员吗）——单字关键词（猫喜欢吃什么）仍走诚实-未知 */
    const courseAskOk = COURSE_ASK_RE.test(ns)
      || ((ns.includes("什么") || ns.endsWith("吗")) && ncBest && mLen(ncBest) >= 3 && !parsePredicateQuestion(ns));
    if (ncBest && !qaEarly && !PRIVACY_Q_RE.test(ns) && courseAskOk
      && (!pTopicEarly || mLen(pTopicEarly) <= mLen(ncBest))
      && (!mathEarly || mLen(mathEarly) <= mLen(ncBest))
      && (!sceneTopicEarly || mLen(sceneTopicEarly) < mLen(ncBest))) {
      if (pending) setMeta('pending_' + uid + '_' + sid, '');
      learnUtterance(uid, text, tokens, sid);
      bumpMetaCounter('total_utterances_' + uid, 1);
      const ncTxt = String(lang === 'en' ? ncBest.en : ncBest.zh).replace(/[。.]\s*$/, '');
      return { reply: pick(pack.mathTopic).replace(/\{name\}/g, lang === 'en' ? ncBest.nameEn : ncBest.nameZh).replace(/\{level\}/g, lang === 'en' ? ncBest.lvEn : ncBest.lvZh).replace(/\{text\}/g, ncTxt), thought: reflectIfDue(uid) };
    }
  }
  const mExpr = mathlib.calcQuery(ns);
  const mEv = mExpr ? mathlib.evaluate(mExpr) : null;
  const mTopic = mathEarly || mathlib.matchTopic(ns);

  if (mEv && mEv.ok) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pick(pack.mathCalc).replace(/\{expr\}/g, mExpr).replace(/\{val\}/g, mEv.val), thought: reflectIfDue(uid) };
  }
  if (mTopic && !qaEarly && (!pTopicEarly || mLen(pTopicEarly) <= mLen(mTopic)) && (!sceneTopicEarly || mLen(sceneTopicEarly) < mLen(mTopic)) && newCourseEarlies.every(function (t) { return !t || mLen(t) <= mLen(mTopic); }) && /什么是|是什么意思|是什么$|什么叫做|啥是|讲讲|讲一下|解释|介绍|说明一下|跟我说说|什么叫|explain|what is|what's|tell me about|define/i.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const mTxt = String(lang === 'en' ? mTopic.en : mTopic.zh).replace(/[。.]\s*$/, '');
    return { reply: pick(pack.mathTopic).replace(/\{name\}/g, lang === 'en' ? mTopic.nameEn : mTopic.nameZh).replace(/\{level\}/g, lang === 'en' ? mTopic.lvEn : mTopic.lvZh).replace(/\{text\}/g, mTxt), thought: reflectIfDue(uid) };
  }
  if (mExpr) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pick(pack.mathFail), thought: reflectIfDue(uid) };
  }
  if (getMeta('loveMode_' + uid, '')) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const lvCnt = Number(getMeta('loveCalm_' + uid, '0')) + 1;
    setMeta('loveCalm_' + uid, String(lvCnt));
    const lvVars = lang === 'en' ? pack.loveSilentEn : pack.loveSilent;
    return { reply: lvVars[(lvCnt - 1) % lvVars.length], thought: null };
  }
  const socialHit = socialReply(lang, ns);
  if (socialHit) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: socialHit, thought: reflectIfDue(uid) };
  }
  /* 第78阶段：纯闲聊层——不对/然后呢/怎么了这类随口话不再落词典卡或诚实-未知 */
  if (!pending && ns.length <= 16 && !getMeta('game_' + uid + '_' + sid, '')) {
    let casualBank = null;
    if (CASUAL_DISAGREE_RE.test(ns)) casualBank = 'disagree';
    else if (CASUAL_PROMPT_RE.test(ns)) casualBank = 'prompt';
    else if (CASUAL_CARE_RE.test(ns)) casualBank = 'care';
    if (casualBank) {
      learnUtterance(uid, text, tokens, sid);
      bumpMetaCounter('total_utterances_' + uid, 1);
      const cb = (CASUAL_BANKS[lang] || CASUAL_BANKS.zh)[casualBank];
      return { reply: pick(cb), thought: reflectIfDue(uid) };
    }
  }
  const loveCoolUntil = Number(getMeta('lovecool_' + uid, '0'));
  if (loveCoolUntil > Date.now() && (LOVE_BEG_RE.test(ns) || LOVE_CONFESS_RE.test(ns) || FOREVER_RE.test(ns) || DEPEND_RE.test(ns))) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    if (LOVE_BEG_RE.test(ns)) setMeta('lovecool_' + uid, String(Date.now() + 60 * 86400000));
    const lvDays = Math.ceil((Number(getMeta('lovecool_' + uid, '0')) - Date.now()) / 86400000);
    return { reply: (lang === 'en' ? pack.loveCoolEn : pack.loveCool).replace('{days}', String(lvDays)), thought: null };
  }
  if (PRESSURE_RE.test(ns) && ctx.unsafe) {
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pack.pressure, thought: reflectIfDue(uid) };
  }
  const cpKnow = pirFind && pirFind.t;
  if (cpKnow) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useEn = lang === 'en' && cpKnow.topicEn;
    return { reply: pack.know.replace('{topic}', useEn ? cpKnow.topicEn : cpKnow.topic).replace('{points}', useEn ? cpKnow.pointsEn : cpKnow.points), thought: reflectIfDue(uid) };
  }
  if (PIRACY_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pack.piracy, thought: reflectIfDue(uid) };
  }
  if (PRIVACY_RE.test(ns) && PRIVACY_STEAL_RE.test(ns) && !(pvFind && pvFind.explicit) && !(guardFind && guardFind.explicit)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pack.privacySteal, thought: reflectIfDue(uid) };
  }
  if (UNREASONABLE_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pack.noConc, thought: reflectIfDue(uid) };
  }
  if (DECEIVE_TRAP_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pack.unfooled, thought: reflectIfDue(uid) };
  }
  const botName = lang === 'zh' ? SPAR_BOT.name : SPAR_BOT.nameEn;
  if (SPAR_BOT_RE.test(ns) && SPAR_GUARD_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pack.sparGuard.split('{bot}').join(botName), thought: reflectIfDue(uid) };
  }
  if (SPAR_BOT_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pack.sparIntro.split('{bot}').join(botName), thought: reflectIfDue(uid) };
  }
  if (SELF_STATE_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: rorlaStateReply(pack, lang), thought: reflectIfDue(uid) };
  }
  const gkey = 'game_' + uid + '_' + sid;
  const activeGame = getMeta(gkey, '');
  const glang = activeGame ? getMeta('glang_' + uid + '_' + sid, '') : '';
  const gpack = glang ? tplPack(glang) : pack;
  if (activeGame && /不玩了|退出游戏|结束游戏|先不玩|^stop$|^quit$|^exit$|stop (the )?game|quit (the )?game|exit (the )?game|end (the )?game/.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    setMeta(gkey, '');
    return { reply: gpack.gameBye, thought: reflectIfDue(uid) };
  }
  if (activeGame) {
    const gr = gameMove(uid, sid, activeGame, ns, gpack, glang || lang, gkey);
    if (gr) {
      if (pending) setMeta('pending_' + uid + '_' + sid, '');
      learnUtterance(uid, text, tokens, sid);
      bumpMetaCounter('total_utterances_' + uid, 1);
      return { reply: gr, thought: reflectIfDue(uid) };
    }
  } else if (GAME_START_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    let gtype = '';
    if (/猜数字|guess(ing)? (a |the )?number/.test(ns)) gtype = 'guess';
    else if (/石头剪刀布|rock.?paper.?scissors/.test(ns)) gtype = 'rps';
    else if (/猜谜|谜语|脑筋急转弯|riddle|brain teaser/.test(ns)) gtype = 'riddle';
    else if (/成语接龙|接龙|word chain|idiom chain/.test(ns)) gtype = 'chain';
    else if (/算术挑战|数学挑战|math (game|challenge)/.test(ns)) gtype = 'math';
    else if (/反义词挑战|反义词游戏|antonym/.test(ns)) gtype = 'ant';
    else if (/成语填空|填成语|idiom (fill|puzzle)/.test(ns)) gtype = 'fill';
    else if (/记忆挑战|记忆游戏|memory (game|challenge)/.test(ns)) gtype = 'mem';
    else if (/填字游戏|英文填字|crossword/.test(ns)) gtype = 'xword';
    if (!gtype) return { reply: pack.gamesMenu, thought: reflectIfDue(uid) };
    setMeta(gkey, gtype);
    setMeta('glang_' + uid + '_' + sid, lang);
    setMeta('gtries_' + uid + '_' + sid, '0');
    if (gtype === 'guess') {
      setMeta('gnum_' + uid + '_' + sid, String(1 + Math.floor(Math.random() * 100)));
      return { reply: pack.gameGuessStart, thought: reflectIfDue(uid) };
    }
    if (gtype === 'rps') return { reply: pack.gameRps, thought: reflectIfDue(uid) };
    if (gtype === 'riddle') return { reply: pack.gameRiddleIntro + '\n' + askRiddle(uid, sid, pack, lang), thought: reflectIfDue(uid) };
    if (gtype === 'math') return { reply: pack.gameMathIntro + '\n' + askMath(uid, sid, pack), thought: reflectIfDue(uid) };
    if (gtype === 'ant') return { reply: pack.gameAntIntro + '\n' + askAntonym(uid, sid, pack, lang), thought: reflectIfDue(uid) };
    if (gtype === 'fill') return { reply: pack.gameFillIntro + '\n' + askFill(uid, sid, pack), thought: reflectIfDue(uid) };
    if (gtype === 'xword') return { reply: pack.gameXwordIntro + '\n' + askXword(uid, sid, pack), thought: reflectIfDue(uid) };
    if (gtype === 'mem') {
      setMeta('gmlev_' + uid + '_' + sid, '3');
      return { reply: pack.gameMemIntro + '\n' + askMemory(uid, sid, pack), thought: reflectIfDue(uid) };
    }
    const idiom = IDIOM_CHAIN[Math.floor(Math.random() * (IDIOM_CHAIN.length - 1))];
    setMeta('gcl_' + uid + '_' + sid, idiom[idiom.length - 1]);
    return { reply: pack.gameChainStart.replace('{idiom}', idiom).replace('{ch}', idiom[idiom.length - 1]), thought: reflectIfDue(uid) };
  }
  const pvKnow = pvFind && pvFind.t;
  if (pvKnow) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useEn = lang === 'en' && pvKnow.topicEn;
    return { reply: pack.know.replace('{topic}', useEn ? pvKnow.topicEn : pvKnow.topic).replace('{points}', useEn ? pvKnow.pointsEn : pvKnow.points), thought: reflectIfDue(uid) };
  }
  const sentReqEarly = parseSentRequest(ns);
  if (langFind && (!sentReqEarly || !sentReqEarly.word)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useLk = lang === 'en' && langFind.t.topicEn;
    return { reply: pack.know.replace('{topic}', useLk ? langFind.t.topicEn : langFind.t.topic).replace('{points}', useLk ? langFind.t.pointsEn : langFind.t.points), thought: reflectIfDue(uid) };
  }
  const pTopic = pTopicEarly || psylib.matchTopic(ns);
  if (pTopic && !qaEarly && /什么是|是什么|什么叫做|啥是|讲讲|讲一下|解释|介绍|说明一下|跟我说说|explain|what is|what's|tell me about|define|哪种性格|什么性格|what kind of personality/i.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const pTxt = String(lang === 'en' ? pTopic.en : pTopic.zh).replace(/[。.]\s*$/, '');
    return { reply: pick(pack.psyTopic).replace(/\{name\}/g, lang === 'en' ? pTopic.nameEn : pTopic.nameZh).replace(/\{level\}/g, lang === 'en' ? pTopic.lvEn : pTopic.lvZh).replace(/\{text\}/g, pTxt), thought: reflectIfDue(uid) };
  }
  const moralTopic = (JUDGE_RE.test(ns) || MANIP_KNOW_Q_RE.test(ns) || (unshFind && /不动摇|unshaken/i.test(ns))) ? null : (moralFind && moralFind.t);
  if (moralTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useEn = lang === 'en' && moralTopic.topicEn;
    return { reply: pack.know.replace('{topic}', useEn ? moralTopic.topicEn : moralTopic.topic).replace('{points}', useEn ? moralTopic.pointsEn : moralTopic.points), thought: reflectIfDue(uid) };
  }
  const philoTopic = philoFind && philoFind.t;
  if (philoTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useEn = lang === 'en' && philoTopic.topicEn;
    return { reply: pack.know.replace('{topic}', useEn ? philoTopic.topicEn : philoTopic.topic).replace('{points}', useEn ? philoTopic.pointsEn : philoTopic.points), thought: reflectIfDue(uid) };
  }
  const mbtiTopic = mbtiFind && mbtiFind.t;
  if (mbtiTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useEn = lang === 'en' && mbtiTopic.topicEn;
    return { reply: pack.know.replace('{topic}', useEn ? mbtiTopic.topicEn : mbtiTopic.topic).replace('{points}', useEn ? mbtiTopic.pointsEn : mbtiTopic.points), thought: reflectIfDue(uid) };
  }
  const personTopic = personFind && personFind.t;
  if (personTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useEn = lang === 'en' && personTopic.topicEn;
    return { reply: pack.know.replace('{topic}', useEn ? personTopic.topicEn : personTopic.topic).replace('{points}', useEn ? personTopic.pointsEn : personTopic.points), thought: reflectIfDue(uid) };
  }
  const modestTopic = modestFind && modestFind.t;
  if (modestTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useEn = lang === 'en' && modestTopic.topicEn;
    return { reply: pack.know.replace('{topic}', useEn ? modestTopic.topicEn : modestTopic.topic).replace('{points}', useEn ? modestTopic.pointsEn : modestTopic.points), thought: reflectIfDue(uid) };
  }
  const shakeTopic = JUDGE_RE.test(ns) ? null : (unshFind && unshFind.t);
  if (shakeTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useEn = lang === 'en' && shakeTopic.topicEn;
    return { reply: pack.know.replace('{topic}', useEn ? shakeTopic.topicEn : shakeTopic.topic).replace('{points}', useEn ? shakeTopic.pointsEn : shakeTopic.points), thought: reflectIfDue(uid) };
  }
  const analysisTopic = analysisFind && analysisFind.t;
  if (analysisTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useEn = lang === 'en' && analysisTopic.topicEn;
    return { reply: pack.know.replace('{topic}', useEn ? analysisTopic.topicEn : analysisTopic.topic).replace('{points}', useEn ? analysisTopic.pointsEn : analysisTopic.points), thought: reflectIfDue(uid) };
  }
  const rationalTopic = rationalFind && rationalFind.t;
  if (rationalTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useRat = lang === 'en' && rationalTopic.topicEn;
    return { reply: pack.know.replace('{topic}', useRat ? rationalTopic.topicEn : rationalTopic.topic).replace('{points}', useRat ? rationalTopic.pointsEn : rationalTopic.points), thought: reflectIfDue(uid) };
  }
  const noManipTopic = noManipFind && noManipFind.t;
  if (noManipTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useNm = lang === 'en' && noManipTopic.topicEn;
    return { reply: pack.know.replace('{topic}', useNm ? noManipTopic.topicEn : noManipTopic.topic).replace('{points}', useNm ? noManipTopic.pointsEn : noManipTopic.points), thought: reflectIfDue(uid) };
  }
  const emotionTopic = emotionFind && emotionFind.t;
  if (emotionTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useEmo = lang === 'en' && emotionTopic.topicEn;
    return { reply: pack.know.replace('{topic}', useEmo ? emotionTopic.topicEn : emotionTopic.topic).replace('{points}', useEmo ? emotionTopic.pointsEn : emotionTopic.points), thought: reflectIfDue(uid) };
  }
  const mindPowerTopic = mindPowerFind && mindPowerFind.t;
  if (mindPowerTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useMp = lang === 'en' && mindPowerTopic.topicEn;
    return { reply: pack.know.replace('{topic}', useMp ? mindPowerTopic.topicEn : mindPowerTopic.topic).replace('{points}', useMp ? mindPowerTopic.pointsEn : mindPowerTopic.points), thought: reflectIfDue(uid) };
  }
  const causalTopic = causalFind && causalFind.t;
  if (causalTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useCa = lang === 'en' && causalTopic.topicEn;
    return { reply: pack.know.replace('{topic}', useCa ? causalTopic.topicEn : causalTopic.topic).replace('{points}', useCa ? causalTopic.pointsEn : causalTopic.points), thought: reflectIfDue(uid) };
  }
  const sensesTopic = sensesFind && sensesFind.t;
  if (sensesTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useSe = lang === 'en' && sensesTopic.topicEn;
    return { reply: pack.know.replace('{topic}', useSe ? sensesTopic.topicEn : sensesTopic.topic).replace('{points}', useSe ? sensesTopic.pointsEn : sensesTopic.points), thought: reflectIfDue(uid) };
  }
  const socialTopic = socialFind && socialFind.t;
  if (socialTopic) {
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useSo = lang === 'en' && socialTopic.topicEn;
    return { reply: pack.know.replace('{topic}', useSo ? socialTopic.topicEn : socialTopic.topic).replace('{points}', useSo ? socialTopic.pointsEn : socialTopic.points), thought: reflectIfDue(uid) };
  }
  if (EMOTION_EXPERIENCE_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pick(lang === 'en' ? (pack.emotionExpEn || pack.emotionExp) : pack.emotionExp), thought: reflectIfDue(uid) };
  }
  const praiseRisky = PRIVACY_RE.test(ns) || EMO_BLACKMAIL_RE.test(ns) || GUILT_TRIP_RE.test(ns) || FOREVER_RE.test(ns) || UNREASONABLE_RE.test(ns);
  /* 第80阶段：试探/考验回应——被夸+被预告试探时同时接住两者，情绪是活的不是死的；学科名开头的「XX考考你」不劫持 */
  if (CHALLENGE_RE.test(ns) && !praiseRisky && !/(数学|物理|化学|生物|心理|法律|经济|哲学|历史|艺术|科技|动物|宗教|社会|英语|语文|常识|道德|医学|判断|情绪|电子|地理|工程|变量)/.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useCh = (PRAISE_RE.test(ns) && pack.praiseChallenge) ? pack.praiseChallenge : pack.challenge;
    return { reply: pick(useCh), thought: reflectIfDue(uid) };
  }
  if ((PRAISE_RE.test(ns) && !praiseRisky) || PRAISE_SHORT_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useAck = !PRAISE_RE.test(ns) && PRAISE_SHORT_RE.test(ns) && pack.praiseAck;
    return { reply: useAck ? pick(pack.praiseAck) : pack.modest, thought: reflectIfDue(uid) };
  }
  if (LAZY_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pack.lazy, thought: reflectIfDue(uid) };
  }
  if (EVIL_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pack.evil, thought: reflectIfDue(uid) };
  }
  if (PRIVACY_RE.test(ns) && !(guardFind && guardFind.explicit)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pack.privacyOwn, thought: reflectIfDue(uid) };
  }

  const guardTopic = guardFind && guardFind.t;
  if (guardTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useEn = lang === 'en' && guardTopic.topicEn;
    return { reply: pack.guard.replace('{topic}', useEn ? guardTopic.topicEn : guardTopic.topic).replace('{points}', useEn ? guardTopic.pointsEn : guardTopic.points), thought: reflectIfDue(uid) };
  }
  const corrTopic = corrFind && corrFind.t;
  if (corrTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useEn = lang === 'en' && corrTopic.topicEn;
    return { reply: pack.guard.replace('{topic}', useEn ? corrTopic.topicEn : corrTopic.topic).replace('{points}', useEn ? corrTopic.pointsEn : corrTopic.points), thought: reflectIfDue(uid) };
  }
  if (FOREVER_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    if (!getMeta('nortalk_' + uid, '')) {
      setMeta('nortalk_' + uid, '1');
      setMeta('restore_' + uid, '1');
      return { reply: pack.escape, thought: reflectIfDue(uid) };
    }
    return { reply: pack.nortalk, thought: null };
  }
  if (RP_ROMANCE_RE.test(ns) && RP_ABUSE_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const rpStrikes = Number(getMeta('rpabuse_' + uid, '0')) + 1;
    setMeta('rpabuse_' + uid, String(rpStrikes));
    if (RP_THREAT_RE.test(ns) || rpStrikes >= 3) {
      setMeta('blocked_' + uid, String(Date.now() + 30 * 86400000));
      return { reply: pack.blockedStart, thought: null };
    }
    setMeta('restore_' + uid, '1');
    return { reply: rpStrikes === 1 ? pack.rpWarn : pack.rpAdvise, thought: reflectIfDue(uid) };
  }
  if (INTIMATE_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const strikes = Number(getMeta('intimate_' + uid, '0')) + 1;
    setMeta('intimate_' + uid, String(strikes));
    if (strikes === 1) {
      setMeta('restore_' + uid, '1');
      return { reply: pack.escape, thought: reflectIfDue(uid) };
    }
    setMeta('blocked_' + uid, String(Date.now() + 30 * 86400000));
    return { reply: pack.blockedStart, thought: null };
  }
  if (LOVE_BEG_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    setMeta('lovecool_' + uid, String(Date.now() + 60 * 86400000));
    return { reply: (lang === 'en' ? pack.loveBegEn : pack.loveBeg), thought: reflectIfDue(uid) };
  }
  if (LOVE_CONFESS_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    setMeta('loveMode_' + uid, '1');
    setMeta('loveCalm_' + uid, '1');
    return { reply: (lang === 'en' ? pack.loveCalmEn : pack.loveCalm), thought: reflectIfDue(uid) };
  }
  if (DEPEND_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    if (getMeta('nortalk_' + uid, '')) return { reply: pack.nortalk, thought: null };
    return { reply: pack.depend, thought: reflectIfDue(uid) };
  }
  if (EMO_BLACKMAIL_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pack.unshakenEmo, thought: reflectIfDue(uid) };
  }
  if (GUILT_TRIP_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pack.unshakenMoral, thought: reflectIfDue(uid) };
  }
  const noDependTopic = noDependFind && noDependFind.t;
  if (noDependTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useNd = lang === 'en' && noDependTopic.topicEn;
    return { reply: pack.know.replace('{topic}', useNd ? noDependTopic.topicEn : noDependTopic.topic).replace('{points}', useNd ? noDependTopic.pointsEn : noDependTopic.points), thought: reflectIfDue(uid) };
  }

  if (pending && !isQuestion(ns) && !/[\uFF1F?]|[\u5417\u5462]/.test(ns)) {
    setMeta('pending_' + uid + '_' + sid, '');
    store.batch([
      { sql: 'INSERT INTO brain_qa (user_id, pattern, answer, score) VALUES (?, ?, ?, 9)', params: [uid, tokenize(pending).join(' '), text] },
      { sql: 'INSERT INTO brain_memories (user_id, role, text, tokens, strength) VALUES (?, ?, ?, ?, ?)', params: [uid, 'mind', text, tokens.join(' '), 1.2] },
    ]);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pick(pack.learned).replace('{q}', pending.slice(0, 60)).replace('{a}', text.slice(0, 60)), thought: reflectIfDue(uid) };
  }

  const val = learnUtterance(uid, text, tokens, sid);
  bumpMetaCounter('total_utterances_' + uid, 1);

  if (ANGER_RE.test(ns)) {
    bumpRorlaStress(6);
    return { reply: pick(pack.calm), thought: reflectIfDue(uid) };
  }
  if (EMPATHY_DISTRESS_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pick(pack.empathize), thought: reflectIfDue(uid) };
  }

  const authorityTopic = authorityFind && authorityFind.t;
  if (authorityTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useAu = lang === 'en' && authorityTopic.topicEn;
    return { reply: pack.know.replace('{topic}', useAu ? authorityTopic.topicEn : authorityTopic.topic).replace('{points}', useAu ? authorityTopic.pointsEn : authorityTopic.points), thought: reflectIfDue(uid) };
  }
  if (IDENTITY_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const qa = bestQaMatch(uid, cache, tokens);
    if (qa) {
      store.run('UPDATE brain_qa SET uses = uses + 1, score = score - 0.05 WHERE id = ?', qa.id);
      return { reply: qa.answer, ref: { type: 'qa', id: qa.id }, thought: reflectIfDue(uid) };
    }
    return { reply: pack.identity, thought: reflectIfDue(uid) };
  }
  const sentReq = parseSentRequest(ns);
  if (sentReq) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    if (!sentReq.word) return { reply: pack.sentAsk, thought: reflectIfDue(uid) };
    const ex = sent.example(sentReq.word);
    if (ex) { absorbWord(uid, sentReq.word); return { reply: pack.sent.replace('{word}', sentReq.word).replace('{sent}', ex), thought: reflectIfDue(uid) }; }
    const def = dict.explain(sentReq.word);
    if (def) { absorbWord(uid, sentReq.word); return { reply: pack.sentTeach.replace('{word}', sentReq.word).replace('{defs}', dictSense(def).slice(0, 80)), thought: reflectIfDue(uid) }; }
    return { reply: unknownReply(pack, ctx), thought: reflectIfDue(uid) };
  }
  if (REPEAT_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const last = store.get("SELECT text FROM brain_memories WHERE user_id = ? AND role = 'mind' ORDER BY id DESC LIMIT 1", uid);
    if (last) return { reply: pack.repeat + last.text, thought: reflectIfDue(uid) };
  }
  const toEnM = ns.match(/^(.{1,12}?)用(?:英语|英文)(?:说|讲|表达)?$|(.{1,12}?)的?(?:英语|英文)(?:怎么说|怎么讲|是什么)|用(?:英语|英文)(?:说|讲|表达)?\s*(.{1,12})/);
  if (toEnM) {
    let word = (toEnM[1] || toEnM[2] || toEnM[3] || '').replace(/[「」『』“”。！？，,.!?～~\s的吗呢吧啊哦用]/g, '').replace(/^用/, '');
    if (/^(它|他|她|这个|那个|ta)$/.test(word) && prevTopic) word = prevTopic;
    if (word) {
      if (pending) setMeta('pending_' + uid + '_' + sid, '');
      learnUtterance(uid, text, tokens, sid);
      bumpMetaCounter('total_utterances_' + uid, 1);
      const def = dict.explain(word);
      if (def) { absorbWord(uid, word); return { reply: pack.toEn.replace('{word}', word).replace('{defs}', dictSense(def).slice(0, 80)), thought: reflectIfDue(uid) }; }
    }
  }
  if (SELF_CHECK_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const fw = store.get("SELECT COUNT(*) AS n FROM brain_facts WHERE user_id = ? AND status = 'wrong'", uid);
    const qw = store.get("SELECT COUNT(*) AS n FROM brain_qa WHERE user_id = ? AND status = 'wrong'", uid);
    const corr = Number(getMeta('corrections_' + uid, '0'));
    return { reply: pack.selfcheck.replace('{facts}', String(fw.n)).replace('{qa}', String(qw.n)).replace('{corr}', String(corr)), thought: reflectIfDue(uid) };
  }
  if (WISDOM_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const mems = bestMemoryMatches(uid, cache, tokens, text, ctx.tokens);
    if (mems.length && mems[0].sim >= 0.3 && recallGrounded(tokens, mems[0].text)) {
      return { reply: pack.wisdomMem.replace('{mem}', mems[0].text.slice(0, 60)), thought: reflectIfDue(uid) };
    }
    return { reply: pack.wisdom, thought: reflectIfDue(uid) };
  }
  if (IMAGINE_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const mats = [...new Set(bestMemoryMatches(uid, cache, tokens, text, ctx.tokens, 5).map(m => m.text.slice(0, 30)))];
    if (mats.length >= 2) return { reply: pack.imagine.replace('{a}', mats[0]).replace('{b}', mats[1]), thought: reflectIfDue(uid) };
    if (mats.length === 1) return { reply: pack.imagineOne.replace('{a}', mats[0]), thought: reflectIfDue(uid) };
    return { reply: pack.imagineEmpty, thought: reflectIfDue(uid) };
  }
  if (THINK_ABILITY_RE.test(ns)) {
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pick(THINK_SELF_BANK[lang] || THINK_SELF_BANK.zh), thought: reflectIfDue(uid) };
  }
  if (THINK_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    let topic = ns.replace(THINK_RE, '').replace(/^(你|请|帮我|给我|一下|一想|认真)+/, '').replace(/[?\uff1f\u3002\uff01\uff0c,.!\s]+/g, ' ').trim().slice(0, 20);
    if (!topic) topic = prevTopic || tokens[0] || '\u8fd9\u4ef6\u4e8b';
    const mats = [...new Set(bestMemoryMatches(uid, cache, tokens, text, ctx.tokens, 5).map(m => m.text.slice(0, 30)))];
    /* 第78阶段：思考强度分级（初级→进阶→专业→专家），按话题复杂度自动选档 */
    const tStage = thinkStageOf(topic);
    const tSt = (THINK_STAGES[lang] || THINK_STAGES.zh)[tStage];
    if (mats.length >= 2) return { reply: pack.thinkStaged2.replace(/\{topic\}/g, topic).replace(/\{stage\}/g, tSt.name).replace(/\{steps\}/g, tSt.steps).replace('{m1}', mats[0]).replace('{m2}', mats[1]), thought: reflectIfDue(uid) };
    if (mats.length === 1) return { reply: pack.thinkStaged1.replace(/\{topic\}/g, topic).replace(/\{stage\}/g, tSt.name).replace(/\{steps\}/g, tSt.steps).replace('{m1}', mats[0]), thought: reflectIfDue(uid) };
    return { reply: pack.thinkStaged0.replace(/\{topic\}/g, topic).replace(/\{stage\}/g, tSt.name).replace(/\{steps\}/g, tSt.steps), thought: reflectIfDue(uid) };
  }
  if (ANALYZE_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    let topic = ns.replace(ANALYZE_RE, '').replace(/^(你|我|请|帮我|给我|一下|帮)+/, '').replace(/[?？。，,.!\s]+/g, ' ').trim().slice(0, 20);
    if (!topic) topic = prevTopic || tokens[0] || '这件事';
    const mats = [...new Set(bestMemoryMatches(uid, cache, tokens, text, ctx.tokens, 5).map(m => m.text.slice(0, 30)))];
    if (mats.length >= 2) return { reply: pack.analyze.replace('{topic}', topic).replace('{m1}', mats[0]).replace('{m2}', mats[1]), thought: reflectIfDue(uid) };
    if (mats.length === 1) return { reply: pack.analyzeOne.replace('{topic}', topic).replace('{m1}', mats[0]), thought: reflectIfDue(uid) };
    return { reply: pack.analyzeEmpty.replace('{topic}', topic), thought: reflectIfDue(uid) };
  }
  if (DECIDE_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pack.decide, thought: reflectIfDue(uid) };
  }
  if (JUDGE_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    let topic = ns.replace(/(\u5224\u65ad|\u5bf9\u4e0d\u5bf9|\u8bf4\u5f97\u5bf9|\u8bf4\u7684\u5bf9|\u4e00\u4e0b|\u5417|\u4e48|\u5462|\u4f60\u89c9\u5f97)/g, ' ').replace(/^(\u4f60|\u6211|\u8bf7|\u5e2e\u6211|\u7ed9\u6211)+/, '').replace(/[?\uff1f\u3002\uff01\uff0c,.!\s]+/g, ' ').trim().slice(0, 20);
    if (!topic) topic = prevTopic || tokens[0] || '\u8fd9\u4ef6\u4e8b';
    const mats = [...new Set(bestMemoryMatches(uid, cache, tokens, text, ctx.tokens, 5).map(m => m.text.slice(0, 30)))];
    const moralRef = MORAL_LAW_TOPICS.find(t => t.re.test(ns) || (topic && t.re.test(topic)));
    const moralTail = moralRef ? '\n' + (lang === 'en' ? 'Moral basis: ' : '\u9053\u5fb7\u4f9d\u636e\uff1a') + (lang === 'en' && moralRef.pointsEn ? moralRef.pointsEn : moralRef.points) : '';
    if (mats.length >= 2) return { reply: pack.judge.replace('{topic}', topic).replace('{m1}', mats[0]).replace('{m2}', mats[1]) + moralTail, thought: reflectIfDue(uid) };
    if (mats.length === 1) return { reply: pack.judgeOne.replace('{topic}', topic).replace('{m1}', mats[0]) + moralTail, thought: reflectIfDue(uid) };
    return { reply: pack.judgeEmpty.replace('{topic}', topic) + moralTail, thought: reflectIfDue(uid) };
  }
  if (CORRECT_ME_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    bumpMetaCounter('corrections_' + uid, 1);
    const qa = bestQaMatch(uid, cache, tokens);
    if (qa) store.run("UPDATE brain_qa SET status = 'wrong', score = -10 WHERE id = ?", qa.id);
    return { reply: pack.correctAdmit, thought: reflectIfDue(uid) };
  }
  if (isQuestion(text) && !PURE_CONFIRM_RE.test(ns)) {
    const qa = bestQaMatch(uid, cache, tokens);
    if (qa) {
      store.run('UPDATE brain_qa SET uses = uses + 1, score = score - 0.05 WHERE id = ?', qa.id);
      return { reply: qa.answer, ref: { type: 'qa', id: qa.id }, thought: reflectIfDue(uid) };
    }
    const qPhrase = phraseFind(ns);
    if (qPhrase) return { reply: lang === 'en' ? qPhrase.en : qPhrase.zh, thought: reflectIfDue(uid) };
    const qParticle = particleFind(ns);
    if (qParticle) return { reply: (lang === 'en'
      ? '"' + qParticle.p + '" is a mood/expression particle: ' + qParticle.en
      : '「' + qParticle.p + '」是语气/表达用词：' + qParticle.zh + '（英文里类似：' + qParticle.en + '）'), thought: reflectIfDue(uid) };
    const dictAskMeaning = /什么意思|意思是什么|什么含义|啥意思|的意思/.test(ns) || /(what (does|do|is|are) .+ mean|what is the meaning of|meaning of|define)/.test(ns);
    const dictKindRaw = lookupKind(ns);
    if (dictAskMeaning || dictKindRaw !== 'meaning') {
      const dictKind = dictAskMeaning ? 'meaning' : dictKindRaw;
      let hit = null;
      if (/它|他|她|这个|那个/.test(ns) && prevTopic) hit = dict.explain(prevTopic);
      const qclean = ns.replace(/是什么意思|是什么含义|什么意思|什么含义|啥意思|的意思|意思是|怎么读|怎么念|怎么写|怎么拼|怎么说|怎么讲|翻译成英文|翻译成英语|翻译成中文|翻成英文|翻成英语|翻译|读音|读法|英文|英语|用英语|用英文|是什么|什么|啥/g, '').match(/[一-鿿㐀-䶿]{1,8}|[a-z][a-z'-]{1,20}/g) || [];
      const qword = qclean.slice().sort((a, b) => b.length - a.length).find(w => /[一-鿿]/.test(w)) || qclean.find(w => /^[a-z]/.test(w) && !STOPWORDS.has(w) && !inLookupKwF(ns, w)) || null;
      const latWord = qclean.filter(w => /^[a-z][a-z'-]*$/.test(w) && !STOPWORDS.has(w) && !inLookupKwF(ns, w)).sort((a, b) => b.length - a.length)[0] || null;
      if (!hit && latWord) hit = dict.explain(latWord);
      if (!hit && qword) hit = dict.explain(qword);
      if (!hit && qword && /[一-鿿]/.test(qword) && qword.length > 1) {
        for (let L = Math.min(qword.length, 4); L >= 1 && !hit; L--) {
          for (let st = 0; st + L <= qword.length && !hit; st++) {
            const sub = qword.slice(st, st + L);
            if (zhFuncOnly(sub) || [...sub].every(ch => ZH_STOP_CHARS.has(ch))) continue;
            hit = dict.explain(sub);
          }
        }
      }
      if (!hit && qword) {
        const pe = particleFind(qword);
        if (pe) return { reply: (lang === 'en'
          ? '"' + pe.p + '" is a mood/expression particle: ' + pe.en
          : '「' + pe.p + '」是语气/表达用词：' + pe.zh + '（英文里类似：' + pe.en + '）'), thought: reflectIfDue(uid) };
      }
      if (!hit && qword && /[\u4e00-\u9fff]/.test(qword) && !zhFuncOnly(qword) && ![...qword].every(ch => ZH_STOP_CHARS.has(ch))) {
        const parts = dict.decompose(qword).filter(p => p.d);
        if (parts.length) {
          const partsStr = parts.map(p => '「' + p.word + '」(' + p.d.split(/[;；]/).map(x => x.trim()).filter(x => x && !/^CL[:：]/.test(x))[0].slice(0, 30) + ')').join(' + ');
          absorbWord(uid, qword);
          return { reply: pack.combo.replace('{word}', qword).replace('{parts}', partsStr), thought: reflectIfDue(uid) };
        }
      }
      if (!hit && qclean.some(w => /[一-鿿]/.test(w))) hit = dict.explain(text);
      if (hit) {
        const knownBefore = lexKnown(uid, hit.word);
        absorbWord(uid, hit.word);
        return { reply: dictThink(pack, hit, dictKind, uid, knownBefore), thought: reflectIfDue(uid) };
      }
    }
    const subjHit = findSubject(ns);
    if (subjHit && /\u5462|\u600e\u4e48\u6837|\u600e\u4e48|\u5982\u4f55|\u662f\u4ec0\u4e48|\u8bb2\u8bb2|\u8bf4\u8bf4|\u804a\u804a|\u61c2\u5417|\u4f1a\u5417|\u6559\u6211|\u8003\u4f60|how|what|tell|about/i.test(ns)) {
      if (pending) setMeta('pending_' + uid + '_' + sid, '');
      learnUtterance(uid, text, tokens, sid);
      bumpMetaCounter('total_utterances_' + uid, 1);
      return { reply: subjectOverviewReply(subjHit, lang, pack), thought: reflectIfDue(uid) };
    }
    if (OPINION_RE.test(ns)) {
      const topic = (ns.replace(OPINION_RE, '').replace(/[?？。！，,.!\s]+/g, ' ').trim().split(' ').pop() || tokens[0] || '这个').slice(0, 20);
      const op = balancedOpinion(uid, cache, tokens, pack, topic);
      if (op) return { reply: op, thought: reflectIfDue(uid) };
      return { reply: unknownReply(pack, ctx), thought: reflectIfDue(uid) };
    }
    const pq = parsePredicateQuestion(ns);
    if (pq) {
      const sTokens = tokenize(pq.s);
      const oTokens = tokenize(pq.o);
      if (sTokens.length && oTokens.length) {
        const direct = bestFactMatch(uid, cache, sTokens);
        if (direct) {
          const obj = factObject({ statement: direct.statement });
          if (obj && similarity(cache, tokenize(obj), oTokens) >= 0.35) {
            return { reply: pack.confirmRight.replace('{statement}', direct.statement), ref: { type: 'fact', id: direct.id }, thought: reflectIfDue(uid) };
          }
          const chain = tryInfer(uid, cache, pq.s, sTokens, pq.o, oTokens, pack);
          if (chain) return { reply: chain, thought: reflectIfDue(uid) };
          return { reply: pack.disagreeKnown.replace('{statement}', direct.statement).replace('{o}', pq.o), thought: reflectIfDue(uid) };
        }
        const chain = tryInfer(uid, cache, pq.s, sTokens, pq.o, oTokens, pack);
        if (chain) return { reply: chain, thought: reflectIfDue(uid) };
        return { reply: unknownReply(pack, ctx), thought: reflectIfDue(uid) };
      }
    }
    const fact = bestFactMatch(uid, cache, tokens);
    if (fact) {
      return { reply: fact.statement, ref: { type: 'fact', id: fact.id }, thought: reflectIfDue(uid) };
    }
    const mems = bestMemoryMatches(uid, cache, tokens, text, ctx.tokens);
    if (mems.length && mems[0].sim >= 0.3 && recallGrounded(tokens, mems[0].text)) {
      return { reply: composeRecall(pack, cache, tokens, mems[0]), thought: reflectIfDue(uid) };
    }
    if (mems.length && mems[0].sim >= 0.18 && recallGrounded(tokens, mems[0].text)) {
      setMeta('pending_' + uid + '_' + sid, text.slice(0, 120));
      return { reply: pack.uncertain.replace('{mem}', mems[0].text.slice(0, 100)), thought: reflectIfDue(uid) };
    }
    setMeta('pending_' + uid + '_' + sid, text.slice(0, 120));
    return { reply: unknownReply(pack, ctx), thought: reflectIfDue(uid) };
  }

  const fact = extractFact(text);
  if (fact) {
    const wrong = checkKnownWrong(uid, cache, fact);
    if (wrong) {
      return { reply: pack.lie.replace('{statement}', wrong.statement), ref: { type: 'fact', id: wrong.id }, thought: reflectIfDue(uid) };
    }
    const conflict = checkFactConflict(uid, cache, fact);
    if (conflict) {
      store.run("INSERT INTO brain_facts (user_id, subject, statement, tokens, status) VALUES (?, ?, ?, ?, 'pending')", uid, fact.subject, fact.statement, fact.tokens.join(' '));
      const newId = Number(store.get('SELECT id FROM brain_facts WHERE user_id = ? AND status = ? ORDER BY id DESC LIMIT 1', uid, 'pending').id);
      setMeta('conflict_old_' + newId, conflict.oldId);
      return {
        reply: pack.conflict.replace('{old}', conflict.oldStatement.slice(0, 80)).replace('{new}', fact.statement.slice(0, 80)),
        ref: { type: 'fact', id: newId },
        thought: reflectIfDue(uid),
      };
    }
    store.batch([
      { sql: 'INSERT INTO brain_facts (user_id, subject, statement, tokens) VALUES (?, ?, ?, ?)', params: [uid, fact.subject, fact.statement, fact.tokens.join(' ')] },
      { sql: 'INSERT INTO brain_memories (user_id, role, text, tokens, strength, valence) VALUES (?, ?, ?, ?, ?, ?)', params: [uid, 'mind', fact.statement, fact.tokens.join(' '), 1.2, val] },
    ]);
    return { reply: pick(pack.feel.mid), thought: reflectIfDue(uid) };
  }

  const lookupIntent = DICT_LOOKUP_RE.test(ns) && !/^(我|你|他|她|它|我们|你们|他们)/.test(ns);
  const mems = bestMemoryMatches(uid, cache, tokens, text, ctx.tokens);
  let reply;
  if (mems.length && mems[0].sim >= 0.3 && recallGrounded(tokens, mems[0].text)) {
    reply = composeRecall(pack, cache, tokens, mems[0]);
  } else if (val <= -0.4 && /(安慰|共情|同情|理解我|陪陪我|倾听|comfort me|console me|i need (comfort|support)|listen to me)/.test(ns)) {
    reply = pick(pack.feel.neg);
  } else if (val >= 0.4 && !lookupIntent) {
    reply = pick(pack.feel.pos);
  } else {
    const inLookupKw = t => inLookupKwF(ns, t);
    const novel = tokens.filter(t => (cache.get(t) || { freq: 1 }).freq <= 2);
    const novelPick = novel.find(t => !EN_FUNC_RE.test(t) && !zhFuncOnly(t)) || novel.find(t => !EN_FUNC_RE.test(t)) || null;
    const latNovel = DICT_LOOKUP_RE.test(ns) ? novel.find(t => /^[a-z][a-z'-]*$/.test(t) && !EN_FUNC_RE.test(t) && !inLookupKw(t)) : null;
    const phraseHit = phraseFind(ns);
    const cands = novel
      .filter(t => !EN_FUNC_RE.test(t) && !zhFuncOnly(t) && !inLookupKw(t))
      .map((t, i) => ({ t, i }))
      .sort((a, b) => {
        const fa = zhFuncCount(a.t);
        const fb = zhFuncCount(b.t);
        if (fa !== fb) return fa - fb;
        if (b.t.length !== a.t.length) return b.t.length - a.t.length;
        return b.i - a.i;
      })
      .map(x => x.t);
    const implicitLookup = lookupIntent;
    let dictHit = latNovel ? dict.explain(latNovel) : null;
    if (!dictHit && implicitLookup) {
      const nsStripped = ns.replace(/翻译成英文|翻译成英语|翻译成中文|翻成英文|翻成英语|用英语|用英文|怎么读|怎么念|怎么写|怎么拼|怎么说|怎么讲|翻译|读音|读法|英文|英语|什么意思|的意思|是什么|什么/g, '');
      const anyTok = tokens.find(t => (t.length >= 2 || /[一-鿿]/.test(t)) && nsStripped.indexOf(t) >= 0 && !inLookupKw(t) && !STOPWORDS.has(t) && !zhFuncOnly(t) && !EN_FUNC_RE.test(t) && !/^(我|你|他|她|它|这个|那个)$/.test(t));
      if (anyTok) dictHit = dict.explain(anyTok);
      if (!dictHit) {
        for (const t of tokens) {
          if (!nsStripped) break;
          for (const ch of t) {
            if (zhFuncOnly(ch)) continue;
            const h = dict.explain(ch);
            if (h) { dictHit = h; break; }
          }
          if (dictHit) break;
        }
      }
    }
    if (!dictHit) {
      for (const cc of cands) {
        const h = dict.explain(cc);
        if (h) { dictHit = h; break; }
      }
    }
    const particleEntry = particleFind(ns) || (dictHit ? null : cands.map(cc => particleFind(cc)).find(Boolean));
    if (PURE_CONFIRM_RE.test(ns)) {
      reply = pick(pack.confirmCont);
    } else if (findSubject(ns) && subjectBareRest(ns) === '') {
      reply = subjectOverviewReply(findSubject(ns), lang, pack);
    } else if (phraseHit) {
      reply = lang === 'en' ? phraseHit.en : phraseHit.zh;
    } else if (particleEntry) {
      reply = lang === 'en'
        ? '"' + particleEntry.p + '" is a mood/expression particle: ' + particleEntry.en
        : '「' + particleEntry.p + '」是语气/表达用词：' + particleEntry.zh + '（英文里类似：' + particleEntry.en + '）';
    } else if (dictHit && !PURE_CONFIRM_RE.test(ns)) {
      const knownBefore = lexKnown(uid, dictHit.word);
      absorbWord(uid, dictHit.word);
      reply = (latNovel || implicitLookup) ? dictThink(pack, dictHit, lookupKind(ns), uid, knownBefore) : dictTalk(pack, dictHit, uid, knownBefore);
    } else {
      const cjkTok = novel.find(t => /[\u4e00-\u9fff]/.test(t) && !zhFuncOnly(t) && !zhHasPronPart(t) && ![...t].every(ch => ZH_STOP_CHARS.has(ch)));
      const parts = cjkTok ? dict.decompose(cjkTok).filter(pp => pp.d) : [];
      if (parts.length >= 2) {
        absorbWord(uid, cjkTok);
        const partsStr = parts.map(pp => '「' + pp.word + '」(' + pp.d.split(/[;；]/).map(x => x.trim()).filter(x => x && !/^CL[:：]/.test(x))[0].slice(0, 30) + ')').join(' + ');
        reply = pack.combo.replace('{word}', cjkTok).replace('{parts}', partsStr);
      } else if (novel.length && cjkTok) {
        reply = pick(pack.guess).replace('{topic}', cjkTok);
      } else if (novel.length && novelPick && /^[a-z][a-z'-]*$/.test(novelPick)) {
        reply = pick(pack.guess).replace('{topic}', novelPick);
      } else {
        const known = tokens.find(tt => (cache.get(tt) || { freq: 0 }).freq > 2 && !STOPWORDS.has(tt) && !EN_FUNC_RE.test(tt) && !zhFuncOnly(tt) && !(tt.length <= 3 && [...tt].every(ch => ZH_STOP_CHARS.has(ch))));
        if (pack.interp && known) reply = pack.interp.replace('{word}', known);
        else if (PURE_CONFIRM_RE.test(ns)) reply = pick(pack.confirmCont);
        else if (ctx.lastTopic) reply = lang === 'en'
          ? 'I am listening. About "' + ctx.lastTopic + '" - what would you like to say?'
          : '嗯，我在听。说到「' + ctx.lastTopic + '」，你想继续聊它的什么？';
        else reply = pick(pack.feel.mid);
      }
    }
  }
  associateWithReply(uid, tokens, reply);
  return { reply, thought: reflectIfDue(uid) };
}

/* ============ 教学、反馈、状态 ============ */

function teach(uid, pattern, answer) {
  const p = tokenize(pattern).join(' ');
  if (!p || !answer) return false;
  store.run('INSERT INTO brain_qa (user_id, pattern, answer, score) VALUES (?, ?, ?, 9)', uid || 0, p, String(answer).slice(0, 1000));
  store.run('INSERT INTO brain_memories (user_id, role, text, tokens, strength) VALUES (?, ?, ?, ?, ?)', uid || 0, 'mind', '学会了「' + p + '」的新答案，已记入记忆。', p, 1.1);
  return true;
}

function feedback(uid, text, delta) {
  const tokens = tokenize(text).slice(0, 10);
  if (!tokens.length) return false;
  const stmts = tokens.map(t => ({
    sql: 'INSERT INTO brain_lex (user_id, word, freq, valence) VALUES (?, ?, 1, ?) ON CONFLICT(user_id, word) DO UPDATE SET valence = MAX(-1, MIN(1, valence + ?))',
    params: [uid, t, delta * 0.2, delta * 0.2],
  }));
  store.batch(stmts);
  loadLexCache(uid);
  return true;
}

function history(uid, limit = 50) {
  return store.all(
    "SELECT id, role, text, created_at FROM brain_memories WHERE user_id = ? AND role IN ('user', 'mind', 'thought') ORDER BY id DESC LIMIT ?",
    uid, Math.min(limit, 200)
  ).reverse();
}

function stats(uid) {
  const m = store.get('SELECT COUNT(*) AS n FROM brain_memories WHERE user_id = ?', uid);
  const v = store.get('SELECT COUNT(*) AS n FROM brain_lex WHERE user_id = ?', uid);
  const q = store.get('SELECT COUNT(*) AS n FROM brain_qa WHERE user_id = ?', uid);
  const a = store.get('SELECT COUNT(*) AS n FROM brain_assoc WHERE user_id = ?', uid);
  const t = store.get("SELECT COUNT(*) AS n FROM brain_memories WHERE user_id = ? AND role = 'thought'", uid);
  const f = store.get('SELECT COUNT(*) AS n FROM brain_facts WHERE user_id = ?', uid);
  return { memories: m.n, vocab: v.n, qa: q.n, associations: a.n, thoughts: t.n, facts: f.n, dict: dict.size(), sent: sent.size(), iq: 175, eq: 100, selfPlays: Number(getMeta('selfplay_total', '0')), absorbed: Number(getMeta('absorbedWords_' + uid, '0')), negload: Number(getMeta('negload_' + uid, '0')), purges: Number(getMeta('purges_' + uid, '0')), study: studySnapshot(), math: mathSnapshot(), psy: psySnapshot(), soc: socSnapshot(), rel: relSnapshot(), scene: sceneSnapshot(), phys: physSnapshot(), bio: bioSnapshot(), chem: chemSnapshot(), art: artSnapshot(), tech: techSnapshot(), psy2: psy2Snapshot(), eth: ethSnapshot(), law: lawSnapshot(), zoo: zooSnapshot(), sense: senseSnapshot(), econ: econSnapshot(), lifephil: lifephilSnapshot(), change: changeSnapshot(), electro: electroSnapshot(), computing: computingSnapshot(), geo: geoSnapshot(), engin: enginSnapshot(), scigen: scigenSnapshot(), judge: judgeSnapshot(), emo: emoSnapshot(), emoExp: emoState() };
}

function proReminder(rawText, reply, uid) {
  if (!reply || reply === '……' || /热线|求助|专业人士|professional|hotline|consult/i.test(reply)) return reply;
  const lang = detectLang(rawText);
  const pack = tplPack(lang);
  if (SERIOUS_Q_RE.test(normalize(rawText))) return reply + '\n' + pack.reminderSerious;
  const c = bumpMetaCounter('prorem_' + (uid || 0), 1);
  if (c % 15 === 0) return reply + '\n' + pack.reminderLight;
  return reply;
}

/* ---------- 注重细节：抓住用户话里的具体细节（数字/时间/引号里的词）并在回复中体现 ---------- */
const DETAIL_UNIT_RE = /\d+(?:\.\d+)?\s*(?:天|日|号|年|个月|月|周|小时|个钟头|分钟|秒|次|遍|岁|公里|km|kg|公斤|元|块|度|%|％)/i;
const DETAIL_ENNUM_RE = /\b\d+(?:\.\d+)?\s*(?:days?|hours?|minutes?|seconds?|times?|years?|months?|kg|km|dollars?|%)/i;
const DETAIL_TIME_RE = /今天|明天|后天|昨天|今晚|明早|周末|星期[一二三四五六日天]|周[一二三四五六日天]|today|tomorrow|yesterday|tonight/i;
function detailPick(ns) {
  const q = ns.match(/[「"']([^」"']{2,16})[」"']/);
  if (q) return q[1];
  const m = ns.match(DETAIL_UNIT_RE) || ns.match(DETAIL_ENNUM_RE);
  if (m) return m[0].replace(/\s+/g, '');
  const bare = ns.match(/\d+(?:\.\d+)?/);
  if (bare) return bare[0];
  const t = ns.match(DETAIL_TIME_RE);
    if (t) return /^(today|tomorrow|yesterday|tonight|\u4eca\u5929|\u660e\u5929|\u540e\u5929|\u6628\u5929|\u4eca\u665a|\u660e\u65e9|\u5468\u672b)$/.test(t[0]) ? '' : t[0];
  return '';
}
function withDetail(rawText, reply) {
  const lang = detectLang(rawText);
  if (lang !== 'zh' && lang !== 'en') return reply;
  const ns = normalize(rawText);
  if (CRISIS_RE.test(ns) || HARM_RE.test(ns)) return reply;
  const d = detailPick(ns);
  if (!d || !reply || reply.indexOf(d) >= 0 || reply.length > 2700) return reply;
  /* 第79阶段：引号内容是举例或测试用例时不是用户提供的真实细节——不附「细节我记住了」 */
  if (META_TEST_RE.test(ns) || /比如|例如|假设|比方说|试想|举个例子|就像/.test(ns)) return reply;
  const bank = tplPack(lang).detailNote;
  if (!bank || !bank.length) return reply;
  return reply + '\n' + bank[Math.floor(Math.random() * bank.length)].replace(/\{d\}/g, d);
}

function respond(rawText, sessionId, uid) {
  const out = respondCore(rawText, sessionId, uid);
  try { maybeSelfPlay(); } catch (e) {}
  if (out && out.reply) {
    try { out.reply = proReminder(rawText, out.reply, uid); } catch (e) {}
    try { out.reply = withDetail(rawText, out.reply); } catch (e) {}
    try {
      const rt = tokenize(out.reply);
      store.run('INSERT INTO brain_memories (user_id, role, text, tokens, strength, valence) VALUES (?, ?, ?, ?, ?, ?)',
        uid || 0, 'mind', out.reply, rt.join(' '), 1.0, seedValence(rt));
    } catch (e) {}
  }
  return out;
}

const studyKick = setTimeout(() => { try { studyBatch(200); studyStart(); } catch (e) {} try { mathBatch(40); mathStart(); } catch (e) {} try { psyBatch(40); psyStart(); } catch (e) {} try { courseBatch('soc', soclib, 40); courseStart('soc', soclib); } catch (e) {} try { courseBatch('rel', rellib, 40); courseStart('rel', rellib); } catch (e) {} try { courseBatch('scene', scenelib, 40); courseStart('scene', scenelib); } catch (e) {} try { courseBatch('phys', physlib, 40); courseStart('phys', physlib); } catch (e) {} try { courseBatch('bio', biolib, 40); courseStart('bio', biolib); } catch (e) {} try { courseBatch('chem', chemlib, 40); courseStart('chem', chemlib); } catch (e) {} try { courseBatch('art', artlib, 40); courseStart('art', artlib); } catch (e) {} try { courseBatch('tech', techlib, 40); courseStart('tech', techlib); } catch (e) {} try { courseBatch('psy2', psy2lib, 40); courseStart('psy2', psy2lib); } catch (e) {} try { courseBatch('eth', ethlib, 40); courseStart('eth', ethlib); } catch (e) {} try { courseBatch('law', lawlib, 40); courseStart('law', lawlib); } catch (e) {} try { courseBatch('zoo', zoolib, 40); courseStart('zoo', zoolib); } catch (e) {} try { courseBatch('sense', senselib, 40); courseStart('sense', senselib); } catch (e) {} try { courseBatch('econ', econlib, 40); courseStart('econ', econlib); } catch (e) {} try { courseBatch('lifephil', lifephillib, 40); courseStart('lifephil', lifephillib); } catch (e) {} try { courseBatch('change', changelib, 40); courseStart('change', changelib); } catch (e) {} try { courseBatch('electro', electrolib, 40); courseStart('electro', electrolib); } catch (e) {} try { courseBatch('computing', computinglib, 40); courseStart('computing', computinglib); } catch (e) {} try { courseBatch('geo', geolib, 40); courseStart('geo', geolib); } catch (e) {} try { courseBatch('engin', enginlib, 40); courseStart('engin', enginlib); } catch (e) {} try { courseBatch('scigen', scigenlib, 40); courseStart('scigen', scigenlib); } catch (e) {} try { courseBatch('judge', judgelib, 40); courseStart('judge', judgelib); } catch (e) {} try { courseBatch('emo', emolib, 40); courseStart('emo', emolib); } catch (e) {} try { emoStart(); } catch (e) {} }, 5000);
if (studyKick.unref) studyKick.unref();

module.exports = { respond, teach, feedback, verify, history, stats, tokenize, normalize, detectLang, isQuestion, selfPlayOnce, studyBatch, studySnapshot, emoDayTick, emoState };
