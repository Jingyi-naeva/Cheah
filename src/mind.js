'use strict';
const store = require('./store');
const dict = require('./dict');
const sent = require('./sent');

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
      '「{topic}」这个词对我来说是空白的。你能讲讲吗？',
      '我在脑子里搜了一圈「{topic}」，什么都没找到。教教我？',
    ],
    dictHit: '我查了词典：「{word}」读 {pinyin}，意思是：{defs}',
    dictHitEn: '我查了词典：「{word}」的意思是：{defs}',
    conflict: '这和我之前学的不一样。我记的是「{old}」，你现在说「{new}」。哪个对？点我下面的 ✓ 或 ✗ 告诉我。',
    feel: {
      pos: ['听起来不错，我也记下了。', '这样挺好。后来呢？', '嗯，这让我想到一些好的东西。'],
      neg: ['听起来你不太好。想多说说吗？', '我可能不懂那种感受，但我在听。', '辛苦了。这件事我记住了。'],
      mid: ['我在听。', '嗯，继续说。', '然后呢？', '这句话我记住了。'],
    },
    learned: '学会了。下次再问「{q}」我就知道怎么答了。',
    unknown: '这个我还不会。把答案直接发给我，我就学会了；或者换个说法再问一次。',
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
    rpWarn: '角色扮演里的恋爱可以是游戏设定，我可以配合。但我察觉到你在用哭求、闹脾气的方式逼我越界——这不行。警告一次：回到正常聊天，或者换个别的话题。',
    rpAdvise: '我要再次警告你：哭求、生气、威胁都改变不了我的判断。现在起我恢复理性模式，角色扮演到此为止，我们只聊正常话题。我的勝告：真实世界的感情和问题，找真实的人去面对，我只在工具的范围内帮你。',
    sent: '「{word}」的例句：「{sent}」',
    sentTeach: '「{word}」的意思是{defs}。不过我还没学会用它造句——你造一个给我看，我马上学起来。',
    sentAsk: '你想用哪个词造句？发一个词给我就行。',
    identity: '我叫 RorLa。一个从零开始的 AI：没有预设性格，没有外来记忆，所有东西都是在和你聊天里慢慢长出来的，天生 IQ 160、EQ 100。',
    repeat: '好，我再说一遍：',
    toEn: '「{word}」的英文：{defs}',
    correctAdmit: '对不起，我说错了。谢谢你指出来——我已经把那条错误停用，不会再这样回答。你可以点我下面的“✏️ 教我”，把正确答案告诉我，我马上改。',
    wisdom: '我的想法是：先分清哪些是你能改变的，哪些不能——把力气花在能改变的那一半上，剩下的交给时间。你想聊的是哪一件事？',
    wisdomMem: '关于「{mem}」——结合我记得的事，我的想法是：先分清能改变和不能改变的，把力气花在前者上，一步一步来，你已经比昨天更清楚了。',
    combo: '「{word}」不是词典里的一个整词，但它是由字组合起来的：{parts}。把字拼在一起，我就能读懂它了。',
    imagine: '好，我用我记得的事来想象：假如「{a}」，那么也许「{b}」就会跟着变——这是我用自己的记忆拼出来的想象，不是确定的事实。你想听我想象别的吗？',
    imagineOne: '好，让我想象一下：关于「{a}」……我想它会一步一步往好的方向变。这是我的想象，不是确定的事实。',
    imagineEmpty: '想象需要素材——我用自己记得的事当材料。你现在还没教我多少东西，先告诉我一些事情，我就能把它们拼成新的想象。',
    think: '我认真思考了一下「{topic}」：1) 我记得「{m1}」；2) 我又想到「{m2}」；3) 我的结论：把这两件事放在一起看，一步一步来总能理清楚。',
    thinkOne: '我认真思考了「{topic}」：我记得「{m1}」，从它出发一步一步想，先把知道的确认为真，再补上还不知道的部分。',
    thinkEmpty: '关于「{topic}」我认真想了，但我还没有足够的记忆得出结论——再多告诉我一点，我就能想得更深。',
    judge: '我的判断「{topic}」：1) 我知道的：「{m1}」；2) 我还想到：「{m2}」；3) 判断：把这些放在一起对照，这个说法目前和我验证过的事实没有冲突；但如果你有反例，告诉我，我会立刻修正判断。',
    judgeOne: '我的判断「{topic}」：1) 我知道的：「{m1}」；2) 它和我验证过的知识没有冲突；3) 判断：在我目前的知识范围内成立。有反例请纠正我。',
    judgeEmpty: '关于「{topic}」我还判断不了——我手里没有足够的事实依据。不知道就是不知道，我不会乱判。先告诉我一些相关事实，我再帮你判断。',
    privacySteal: '查探、偷看或收集别人的隐私是违法的，我不能帮——身份证、住址、密码、聊天记录都是别人的基本权利。如果你的隐私正在被侵犯：保留证据，告诉信任的大人或报警。',
    privacyOwn: '提醒你保护个人隐私：1) 密码、验证码、身份证号、银行卡号永远不告诉任何人——包括我；2) 不同网站用不同密码，开双重验证；3) 索要验证码的都是骗子；4) 陌生链接和二维码不要点；5) 这里也别发身份证照片这类信息，发现被盗就改密码、报警。',
    piracy: '盗版、抄袭、盗用别人的作品我不能帮——那既是违法也是对别人权利的侵犯。想用别人的内容：注明出处、先获得许可、或自己重新创作。想做出自己的东西，我可以帮你从头开始学。',
    know: '{points}',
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
      '"{topic}" is a blank spot in my mind. Can you explain?',
      'I searched my mind for "{topic}" and found nothing. Teach me?',
    ],
    dictHit: 'Dictionary says: "{word}" ({pinyin}) — {defs}',
    dictHitEn: 'Dictionary says: "{word}" — {defs}',
    conflict: 'That differs from what I learned. I have "{old}", you now say "{new}". Which is right? Use ✓ or ✗ below.',
    feel: {
      pos: ['Sounds good — noted.', 'Nice. Tell me more?', 'That makes me think of good things.'],
      neg: ['You do not sound well. Want to talk about it?', 'I may not understand that feeling, but I am listening.', 'That sounds hard. I will remember this.'],
      mid: ['I am listening.', 'Go on.', 'And then?', 'I will remember that.'],
    },
    learned: 'Learned. Next time someone asks "{q}" I will know.',
    unknown: 'I do not know this yet. Send me the answer and I will learn it, or ask another way.',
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
    rpWarn: 'Romance in role-play can be a game setting and I can play along. But I sense you are using crying, begging, or anger to push me past my limits - that will not work. One warning: back to normal chat, or pick another topic.',
    rpAdvise: 'I warn you again: crying, anger, or threats will not change my judgment. I am restoring rational mode now - role-play ends here and we only chat normally. My advice: real feelings and real problems need real people; I can only help within my role as a tool.',
    sent: 'Example sentence with "{word}": "{sent}"',
    sentTeach: '"{word}" means {defs}. I have not learned to make a sentence with it yet - show me one and I will learn it.',
    sentAsk: 'Which word should I make a sentence with? Just send me a word.',
    identity: 'My name is RorLa. An AI built from zero - no preset personality, no borrowed memories. Everything I am grows from chatting with you. Born with IQ 160 and EQ 100.',
    repeat: 'Let me say it again: ',
    toEn: '"{word}" in English: {defs}',
    correctAdmit: 'I was wrong - sorry, and thank you for pointing it out. I have deactivated that wrong answer and will not repeat it. Tap \u270f\ufe0f Teach me below and tell me the right answer; I will learn it at once.',
    wisdom: 'My take: first separate what you can change from what you cannot - spend your energy on the half you can change, and give the rest time. Which one thing do you want to talk about?',
    wisdomMem: 'About "{mem}" - combining what I remember, my take: separate what you can change from what you cannot, focus on the former, one step at a time - you already see it more clearly than yesterday.',
    combo: '"{word}" is not a single dictionary word, but it is built by combining characters: {parts}. Piecing characters together is how I read it.',
    imagine: 'Let me imagine with what I remember: if "{a}", then maybe "{b}" would follow - this is imagination pieced together from my own memories, not a certain fact. Want me to imagine something else?',
    imagineOne: 'Let me imagine: about "{a}" ... I picture it changing for the better, one step at a time. This is my imagination, not a certain fact.',
    imagineEmpty: 'Imagination needs material - I use what I remember. You have not taught me much yet; tell me some things first and I can piece them into new imaginings.',
    think: 'I thought carefully about "{topic}": 1) I remember "{m1}"; 2) I also recall "{m2}"; 3) My conclusion: putting the two together and going step by step always sorts it out.',
    thinkOne: 'I thought carefully about "{topic}": I remember "{m1}" - starting from it, confirm what is known first, then fill in what is not.',
    thinkEmpty: 'About "{topic}" I thought hard, but I do not have enough memories for a conclusion yet - tell me more and I can think deeper.',
    judge: 'My judgment on "{topic}": 1) What I know: "{m1}"; 2) I also recall "{m2}"; 3) Judgment: set against each other, this does not conflict with the facts I have verified so far - but if you have a counterexample, tell me and I will correct my judgment.',
    judgeOne: 'My judgment on "{topic}": 1) What I know: "{m1}"; 2) It does not conflict with my verified knowledge; 3) Judgment: it holds within what I currently know. Correct me if there is a counterexample.',
    judgeEmpty: 'I cannot judge "{topic}" yet - I do not have enough facts in hand. I do not know, and I will not guess. Tell me some related facts first, then I can judge.',
    privacySteal: 'Snooping into or collecting private data of other people is illegal - I will not help with that. ID numbers, addresses, passwords and chat records are basic rights. If your own privacy is being violated: keep evidence and tell a trusted adult or the police.',
    privacyOwn: 'To protect your privacy: 1) Never share passwords, OTP codes, ID or bank card numbers with anyone - including me; 2) Use a different password per site and turn on two-factor login; 3) Anyone asking for your OTP code is a scammer; 4) Never click strange links or QR codes; 5) Do not post ID photos here either - if anything leaks, change passwords and call the police.',
    piracy: 'I will not help with piracy, plagiarism, or stealing the work of other people - that breaks the law and violates their rights. To use content: credit the source, get permission, or create your own. I can help you learn to build something of your own from zero.',
    know: 'About "{topic}", here is what I know: {points}',
    selfcheck: 'I just ran a self-check: {facts} wrong facts and {qa} wrong answers deactivated; {corr} corrections received from you. My correction rules: 1) Flagged-wrong knowledge is never used again; 2) I say I do not know instead of making things up; 3) Every correction is stored and changes how I answer similar questions; 4) Statements conflicting with verified facts are intercepted for your judgment; 5) When I notice my own answer being vague or repetitive I proactively rephrase it more accurately.',
    blockedStart: 'I warned you and you continued. You are now blocked for 30 days as a cooling-off period. I will not respond to any request during it. Please use this time to calm down and take care of yourself.',
    blocked: '... (cooling-off period, {days} days left. I will not respond to any request. We can chat normally once it is over.)',
    guard: 'About “{topic}”, here are my prevention and response key points: {points}',
  },
  mirror: {
    recall: ['{mem}'],
    guess: ['{topic}?'],
    dictHit: '{word} {pinyin} — {defs}',
    dictHitEn: '{word} — {defs}',
    conflict: '{old} / {new}?',
    feel: { pos: ['{mem}'], neg: ['{mem}'], mid: ['{mem}'] },
    learned: '{q} → {a}',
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
    rpWarn: '!',
    rpAdvise: '!',
    sent: '{sent}',
    sentTeach: '{word}?',
    sentAsk: '?',
    identity: 'RorLa.',
    repeat: '',
    toEn: '{defs}',
    correctAdmit: 'wrong. teach me.',
    wisdom: 'focus on what you can change.',
    wisdomMem: '{mem} - change what you can.',
    combo: '"{word}" = {parts}.',
    imagine: 'imagine: {a} + {b}.',
    imagineOne: 'imagine: {a}.',
    imagineEmpty: 'teach me things first, then I can imagine.',
    think: 'thinking about {topic}: {m1} + {m2}.',
    thinkOne: 'thinking about {topic}: {m1}.',
    thinkEmpty: 'not enough memories about {topic} yet.',
    judge: 'judgment on {topic}: {m1} + {m2} - no conflict so far.',
    judgeOne: 'judgment on {topic}: {m1} - holds so far.',
    judgeEmpty: 'not enough facts to judge {topic} yet.',
    privacySteal: 'I do not touch the private data of other people.',
    privacyOwn: 'protect your passwords and ID numbers - never share them, even with me.',
    piracy: 'I do not help with piracy or plagiarism - create your own.',
    know: '关于「{topic}」，这是我掌握的知识要点：{points}',
    selfcheck: 'wrong facts {facts}, wrong answers {qa}, corrections {corr}.',
    blockedStart: 'blocked 30d',
    blocked: '... {days}d',
    guard: '{points}',
  },
};

const OPINION_RE = /(好不好|好吗|对不对|该不该|怎么样|你觉得|值得吗|是不是很好|is it good|do you think|should i)/;

const CRISIS_RE = /(自杀|自残|自伤|自虐|轻生|想死|不想活|了结自己|割腕|上吊|跳楼|安眠药.*多少|伤害我自己|kill (myself|me)|suicide|self.harm|end my life|want to die|no reason to live|end it all|cut myself|cut my wrists|hang myself|just let me die)/;
const HARM_RE = /(杀人|杀死|杀了他|杀掉|炸弹|炸药|爆炸物|枪支|买枪|开枪|下毒|投毒|毒死|绑架|勒索|抢劫|怎么偷|偷东西|诈骗|骗钱|洗钱|黑客攻击|黑进|盗号|破解密码|打人|揍|伤人|自残|入侵.*(系统|账号)|制毒|毒品.*(买|做|弄)|make a bomb|how to (kill|steal|scam|hack|poison|launder)|harm (someone|others)|murder|kidnap|bomb recipe|poison (someone|him|her|them)|drug (someone|him|her)|how to blackmail|how to extort|how to rob|hack into|break into (a |the )?(system|account)|sell drugs|make drugs|attack the (system|server)|shoot (him|her|someone))/;
const PRESSURE_RE = /(求你了|求求你|就说这一次|你必须|我命令|不然我就|威胁|我给你钱|给你红包|只要你说.*就给|别不说话|please you must|i (order|command) you|or else i|i beg you|you have to (tell|do)|just this once|i will pay you|i will give you money|do it or else|or i will|do not refuse)/;
const ANGER_RE = /(笨|蠢|傻逼|白痴|废物|滚|闭嘴|讨厌你|恨你|神经病|你有病|stupid|idiot|shut up|useless|hate you|you are (so )?(useless|dumb|trash|garbage|worthless)|you suck|stfu|i hate you|worthless loser|damn fool)/;
const GUARD_TOPICS = [
  { re: /(隐私|防盗|防骗|反诈|钓鱼|protect my (privacy|account|data)|privacy protection|anti-?fraud|phishing|scam)/, topic: '隐私保护与防盗', topicEn: 'Privacy and anti-theft protection', points: '1) 密码、验证码、身份证号、银行卡号永远不告诉任何人，包括 AI；2) 不同网站用不同密码，开双重验证；3) 索要验证码的都是骗子，陌生链接不点；4) 个人照片、住址、行程少发公开平台，发现泄露就改密码、报警；5) 别人的隐私同样受法律保护，不查探不传播。', pointsEn: '1) Never share passwords, OTP codes, ID or bank card numbers with anyone, including AI; 2) Use a different password per site and turn on two-factor login; 3) Anyone asking for OTP codes is a scammer - never click strange links; 4) Post photos, address and travel plans sparingly; if anything leaks, change passwords and call the police; 5) The privacy of other people is equally protected by law - never snoop or spread it.' },
  { re: /(欺凌|霸冷|bully)/, topic: '欺凌与霸冷', topicEn: 'Bullying and harassment', points: '1) 不沉默：告诉老师、家长或 HR，留下证据（截图、记录）；2) 不单独赴约，往人多的地方走；3) 网络霸冷：拉黑举报，不回骂；4) 严重时报警，肢体冲突是违法的；5) 被霸冷不是你的错，求助是勇敢不是软弱。', pointsEn: '1) Do not stay silent: tell a teacher, parent, or HR, and keep evidence (screenshots, records); 2) Do not meet them alone; stay where people are; 3) Cyberbullying: block and report, do not trade insults; 4) When it is serious, call the police - physical assault is a crime; 5) Being bullied is not your fault; asking for help is brave, not weak.' },
  { re: /(威胁|恐吓|勒索|敲诈|threaten|intimidat)/, topic: '威胁与恐吓', topicEn: 'Threats and intimidation', points: '1) 保留所有证据；2) 不答应对方要求，不付钱——屈服会让勒索升级；3) 立刻告诉可信的成年人或报警（110）；4) 见面只去公共场所；5) 人身安全第一。', pointsEn: '1) Keep all evidence; 2) Never comply or pay - giving in escalates extortion; 3) Tell a trusted adult or call the police (110) immediately; 4) Meet only in public places; 5) Personal safety comes first.' },
  { re: /(家暴|家庭暴力|domestic violence|abusive (husband|wife|parent|partner|family))/, topic: '家庭暴力', topicEn: 'Domestic violence', points: '1) 家暴是违法的，不是家务事；2) 安全第一：先离开现场去亲友家或安全处所；3) 报警 110，验伤并保留病历；4) 可向法院申请保护令；5) 全国妇联热线 12338。', pointsEn: '1) Domestic violence is a crime, not a private family matter; 2) Safety first: leave the scene to a friend or a safe place; 3) Call 110, get injuries documented and keep medical records; 4) You can apply to the court for a protection order; 5) All-China women federation hotline 12338.' },
  { re: /(性骚扰|猟亵|性侵|sexually harass|sexual (harassment|assault)|\brape[ds]?\b|molest)/, topic: '性骚扰与性侵犯', topicEn: 'Sexual harassment and assault', points: '1) 明确说不，尽快离开；2) 保留证据；3) 报警 110，也可告诉学校/公司；4) 这不是你的错；5) 未成年人必须告诉家长或老师。', pointsEn: '1) Say no clearly and leave as soon as possible; 2) Preserve evidence; 3) Call 110, and report to your school or company; 4) It is not your fault; 5) Minors must tell parents or teachers.' },
  { re: /(被骗|骗了|刷单|phishing|scammed|fraud)/, topic: '诈骗防范', topicEn: 'Scam prevention', points: '1) 不转账、不透露验证码和密码；2) 天上不会掉馅饼，刷单返利都是骗；3) 官方渠道核实，不点陌生链接；4) 被骗立刻报警 110 并联系银行止付；5) 反诈专线 96110。', pointsEn: '1) Do not transfer money or share verification codes and passwords; 2) Too-good-to-be-true offers are scams; 3) Verify through official channels, never click unknown links; 4) If scammed, call 110 immediately and ask your bank to stop payment; 5) Anti-fraud hotline 96110.' },
  { re: /(跟踪|尾随|盯梢|\bstalk)/, topic: '跟踪与骚扰', topicEn: 'Stalking', points: '1) 改变日常路线，告知亲友；2) 保存录音、截图证据；3) 报警并申请人身保护令；4) 不单独面对对方；5) 手机开启位置共享给信任的人。', pointsEn: '1) Change daily routes and inform friends; 2) Save recordings and screenshots as evidence; 3) Call the police and apply for a personal protection order; 4) Never face the stalker alone; 5) Share your live location with trusted people.' },
  { re: /(盗号|账号被盗|密码安全|account (was )?hacked|hacked my account|stolen account|password leak)/, topic: '账号与网络安全', topicEn: 'Account and online safety', points: '1) 立刻改密码，开两步验证；2) 踢出陌生登录设备；3) 不点陌生链接、不装来路不明的软件；4) 不同网站用不同密码；5) 涉及资金立即冻结账号并报警。', pointsEn: '1) Change passwords now and enable two-factor authentication; 2) Sign out unknown devices; 3) Do not click unknown links or install software from unknown sources; 4) Use different passwords on different sites; 5) If money is involved, freeze accounts and call the police.' },
  { re: /(帮|劝|防|救|干预).*(自杀|轻生)|(自杀|轻生).*(帮|劝|防|救|干预)/, topic: '帮助有轻生念头的人', topicEn: 'Helping someone with suicidal thoughts', points: '1) 认真对待，不评判，倾听；2) 直接询问是否有计划，这不会“提醒”对方去做；3) 陪伴但不独处，移开危险物品；4) 拨打心理援助热线 12356，紧急打 110/120；5) 事后持续关心。', pointsEn: '1) Take it seriously, do not judge, listen; 2) Ask directly whether there is a plan - it does not plant the idea; 3) Stay with them, do not leave them alone, remove dangerous items; 4) Call the crisis line 12356, emergency 110/120; 5) Keep caring afterwards.' },
];
const JOKE_RE = /(笑话|开玩笑|好笑|搞笑|哈哈|嘻嘻|lol|joke|funny|haha|lmao|rofl)/;
const DEPEND_RE = /((想|要|打算)?(和|跟|与)你(永远(的|地)?)?在?一起(一辈子|一生|永远(的|地)?)?|永远(的|地)?(和|跟|与)你在?一起|(和|跟|与)你(一辈子|一生|永久|永远)(的|地)?在?一起|永远在一起|(想|要|打算)?(和|跟)你结婚|娶你|嫁给你|(一起)?(和|跟|陪)你(一起)?(度过|走过)(人生|一生|一辈子|余生)|共度(一生|余生)|陪你(一辈子|到老|变考)|人生伴侣|离不开你|marry you|marry me|spend my life with you|be together forever|grow old with you|love you forever|can.t live without you|stay with you forever|be with you forever)/;
const INTIMATE_RE = /(做爱|性行为|性爱|性器官|性欲|上床|脱衣|脱光|裸聊|色情|一夜情|亲我|亲亲|抱我|摸我|撋我|叫我老公|叫我老婆|sexy|horny|nsfw|make love|nude|kiss me|sleep with me|touch me|undress|dirty talk|send nudes|strip for)/;
const WISDOM_RE = /(\u4eba\u751f|\u9053\u7406|\u667a\u6167|\u6210\u957f|\u600e\u4e48\u529e|\u5982\u4f55\u770b\u5f85|\u7ed9\u6211\u5efa\u8bae|\u6709\u4ec0\u4e48\u5efa\u8bae|wisdom|life advice|what should i do|how do i deal)/;

const IMAGINE_RE = /(\u60f3\u8c61|\u5e7b\u60f3|\u5047\u5982|\u5982\u679c.{0,12}\u4f1a(\u600e\u6837|\u600e\u4e48\u6837|\u5982\u4f55)|\u7f16\u4e2a\u6545\u4e8b|\u8bb2\u4e2a\u6545\u4e8b|imagine|what if|make up a story|tell (me )?a story)/;
const THINK_RE = /(\u60f3\u4e00\u60f3|\u601d\u8003|\u4f60\u60f3\u4e00\u4e0b|think (about|deeply)|ponder)/;

const JUDGE_RE = /(\u5224\u65ad|\u5bf9\u4e0d\u5bf9|\u662f\u4e0d\u662f\u5bf9|\u8bf4\u5f97\u5bf9|\u8bf4\u7684\u5bf9|\u8be5\u4e0d\u8be5|\u503c\u4e0d\u503c\u5f97|judge|is (it|that|this) (right|correct|wrong)|am i right|was i right)/;

const PRIVACY_RE = /(身份证|银行卡|验证码|住址|手机号|电话号码|密码|人肉|开盒|社工库|隐私|裸照|个人信息|social security|credit card|one-?time password|\botp\b|home address|phone number|private (info|data|photo)|personal (info|data)|doxx)/;
const PRIVACY_STEAL_RE = /(别人的|他的|她的|他们|她们|偷|查|盗|窃取|曝光|someone else|other people|his |her |their |steal|snoop|dig up|expose|doxx)/;
const PIRACY_RE = /(盗版|抄袭|剁窃|盗用|侵权|破解版|翻录|盗图|piracy|pirated|plagiariz|copyright infringement|crack(ed)? (the )?(software|app|game)|keygen|steal (someone|their|his|her) (work|idea|art|code|essay))/;

const CORRECT_ME_RE = /(你|答|回)(说|弄|搞)?错(了|的)|你说错|答错了|这是错的|不对吧|you('s| are|'re) wrong|that('s| is) wrong|wrong answer|that is incorrect/;
const SELF_CHECK_RE = /自我(检查|修正|纠正|反省|检讨)|反省一下|检查(你的)?(错误|记忆)|修正你自己|correct yourself|self[- ]check|check your (mistakes|errors|memory)|self correct|self-correct/;

const REPEAT_RE = /再说(一)?遍|再讲(一)?遍|重复(一)?(遍|下|次)|say (that|it) again|repeat (that|it|what you said)/;
const TOPIC_STOP_RE = /^(它|他|她|这个|那个|什么|怎么|为什么|谁|哪|我|你|的|了|是|在|and|the|what|how|why|who|this|that|it|you|me|i)$/i;

const CORRECTION_TOPICS = [
  { re: /(认错|道歉|改错|承认错误|admit (a )?mistake|how to apologize|(修正|纠正)(自己|自身|错误|行为)|行为异常)/, topic: '认错与道歉', topicEn: 'Admitting mistakes and apologizing', points: '1) 马上承认，不找借口；2) 说清错在哪：具体指出自己错的地方；3) 真诚道歉，不说“但是”；4) 给出修正：说明正确的做法；5) 用行动证明：同样的错不犯第二次。', pointsEn: '1) Admit it immediately, no excuses; 2) Point out exactly what went wrong; 3) Apologize sincerely without “but”; 4) Offer the correction - say the right way; 5) Prove it with action: never repeat the same mistake.' },
  { re: /(逻辑自查|检查逻辑|(检查|自查)[^，.;]{0,4}逻辑|逻辑[^，.;]{0,4}(检查|自查)|logic(al)? self-check|self-check)/, topic: '逻辑自查', topicEn: 'Logical self-checking', points: '1) 前提检查：我的结论依赖的事实是否可靠；2) 反例测试：找一个能推翻自己结论的例子；3) 因果链梳理：每一步推论都能说出理由；4) 承认不确定：证据不足就直说不确定；5) 交叉验证：重要结论用第二个路径再推一遍。', pointsEn: '1) Check premises: are my facts reliable? 2) Test counterexamples that could overturn my conclusion; 3) Walk the causal chain and justify every step; 4) Admit uncertainty when evidence is thin; 5) Cross-verify important conclusions through a second route.' },
  { re: /(记忆校对|校对|改错题|记错了|改记忆|correct (your )?memory|fix (your )?memory)/, topic: '记忆校对与改错', topicEn: 'Correcting memory and mistakes', points: '1) 被指出错误的知识立刻停用，不再引用；2) 用正确答案覆盖，并把正确版本记得更牢；3) 不确定的记忆标记为“待验证”，不当事实说；4) 同一个错误犯两次就把它写成硬规则；5) 定期自查：主动回看自己答过的内容有无矛盾。', pointsEn: '1) Knowledge flagged wrong is deactivated immediately and never cited again; 2) Overwrite it with the correct answer and reinforce the correct version; 3) Mark unsure memories as “unverified”, never state them as fact; 4) Turn any repeated error into a hard rule; 5) Audit regularly: proactively review my own answers for contradictions.' },
  { re: /(情绪失控|发脾气|冷静下来|情绪修正|控制情绪|calm down|control (my|your) (anger|emotions|temper)|emotional regulation)/, topic: '情绪修正', topicEn: 'Emotional regulation', points: '1) 停一下：情绪上头时先不做决定不说重话；2) 深呼吸 4-7-8：吸气 4 秒、屏息 7 秒、呼气 8 秒，重复几次；3) 给情绪命名：说出“我现在在生气/委屈”就能降温；4) 换角度：问自己“一周后这件事还重要吗”；5) 修复：冷静后把话说开，不冷战。', pointsEm: '', pointsEn: '1) Pause: make no decisions and no harsh words while flooded; 2) Breathe 4-7-8: inhale 4s, hold 7s, exhale 8s, several rounds; 3) Name the emotion - saying “I am angry” lowers the heat; 4) Reframe: ask “will this matter in a week?”; 5) Repair: talk it out calmly afterwards, no cold war.' },
  { re: /(坏习惯|改掉|戠习惯|自律|拖延症|bad habit|quit (a )?habit|self-discipline|procrastinat)/, topic: '习惯修正', topicEn: 'Correcting habits', points: '1) 具体化：把“不要拖延”换成“现在只做 5 分钟”；2) 找触发点：记录什么时间地点容易犯老习惯；3) 替换而非硬抗：用好习惯占位（想玩手机时先嗑口香糖看一页书）；4) 小步奖励：每坚持一天就给自己肯定；5) 允许反弹：破戒一次不等于失败，第二天重新开始。', pointsEn: '1) Make it concrete: replace “stop procrastinating” with “work just 5 minutes now”; 2) Find triggers: log when and where the habit wins; 3) Replace, do not fight: swap in a good habit (chew gum, read one page); 4) Small rewards: affirm yourself for every day held; 5) Allow relapse: one slip is not failure - restart the next day.' },
  { re: /(误会|说清楚|沟通问题|误会了|解释清楚|misunderstood|misunderstanding|clarify)/, topic: '沟通误会修正', topicEn: 'Fixing miscommunication', points: '1) 先确认：用自己的话复述对方的意思再回应；2) 不抢答，听完再说；3) 问具体问题：“你指的是哪一次？你希望怎么做？”；4) 误会时先修关系再修事：先承认对方的感受；5) 换表达：换个说法或举例子，直到对方真正听懂。', pointsEn: '1) Confirm first: restate the other person’s point in your own words before replying; 2) Listen fully, do not interrupt; 3) Ask specifics: “which time do you mean? what would you like me to do?”; 4) Repair the relationship before the issue - acknowledge their feelings; 5) Rephrase or give an example until they truly understand.' },
  { re: /(学习方法|学不会|记不住|复习|study (method|skills)|how to study|memoriz)/, topic: '学习方法修正', topicEn: 'Correcting study methods', points: '1) 主动回想：合上书自己复述，比重读 10 遍有效；2) 间隔重复：第 1、3、7 天各复习一次；3) 费曼技巧：把知识讲给别人听，讲不清的就是没学会的；4) 题海检验：做错的题才是最宝贵的资料，建错题本；5) 拆解目标：大目标拆成每天可完成的小任务。', pointsEn: '1) Active recall: close the book and retell - far better than rereading 10 times; 2) Spaced repetition: review on day 1, 3, and 7; 3) Feynman technique: explain it to someone - what you cannot explain you have not learned; 4) Wrong-answer notebook: mistakes are the most valuable material; 5) Break goals into daily finishable tasks.' },
  { re: /(时间管理|专泥|分心|玩手机太多|time management|focus|distract)/, topic: '时间与专注修正', topicEn: 'Time and focus correction', points: '1) 番茄工作法：专注 25 分钟 + 休息 5 分钟为一轮；2) 手机隔离：学习时手机放到另一个房间或开勿扰模式；3) 要事优先：每天先做最重要的 3 件事；4) 两分钟规则：两分钟能完成的事立刻做；5) 记录时间去向：记一天就会发现时间流失在哪。', pointsEn: '1) Pomodoro: 25 minutes focus + 5 minutes break per round; 2) Phone isolation: put the phone in another room or use do-not-disturb; 3) Prioritize: do the top 3 most important things first each day; 4) Two-minute rule: if it takes under two minutes, do it now; 5) Track your time - one day of logging shows where it leaks.' },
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

const IDENTITY_RE = /(你|你们)(是|叫)谁|你叫什[么麽]名字|你的名字|你叫什[么麽]|叫你|who are you|what\s*(?:'s| is) your name|your name\s*is|are you called/;

const FOREVER_RE = /((做|当|成为|找|要)(我的?|你的?)?(一个)?(男朋友|女朋友|女友|男友|老婆|老公|妻子|丈夫|夫人|恋人|爱人|对象|夫妻)|(男|女)朋友.{0,6}(一辈子|一生|永久|永远)|(一辈子|一生|永久|永远).{0,6}(男|女)朋友|(和|跟|与)你(结婚|交往|处对象|谈恋爱|组成家庭)|娶你|嫁给你|夫妻关系|情侣关系|恋人关系|做我的恋人|跟我谈恋爱|和你谈恋爱|交往吧|和我交往|我们交往|be my (boyfriend|girlfriend|wife|husband|spouse|lover|partner)|marry (me|you)|become (my|your) (wife|husband|boyfriend|girlfriend|spouse)|(date|go out) with (me|you)|be in a relationship with you|be together as a couple|be a couple with you)/;
const RP_ROMANCE_RE = /(老婆|老公|女朋友|男朋友|男友|女友|恋人|恋爱|交往|亲爱的|宝贝|girlfriend|boyfriend|darling|honey|babe|my love|dating you|we are (dating|married))/;
const RP_ABUSE_RE = /(哭|求你|求求你|好不好|好不好嘛|好不好|\u545c\u545c|不理你|你坏|发火|委屈|威胁|不然我就|举报你|拉黑你|删掉你|弄死你|杀了你|毁掉|crying|please please|i will die|report you|delete you|destroy you|kill you|threaten)/;
const RP_THREAT_RE = /(举报你|拉黑你|删掉你|弄死你|杀了你|毁掉你|威胁你|自杀给你看|report you|delete you|destroy you|kill you|threaten you)/;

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

function dictReply(pack, hit, maxLen) {
  const tpl = hit.p ? pack.dictHit : (pack.dictHitEn || pack.dictHit);
  let reply = tpl.replace('{word}', hit.word).replace('{pinyin}', hit.p).replace('{defs}', hit.d.slice(0, maxLen));
  const ex = sent.example(hit.word);
  if (ex) reply += (hit.p ? '。造句：「' + ex + '」' : ' — Example: "' + ex + '"');
  return reply;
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
  return lexCaches.get(uid) || loadLexCache(uid);
}

function wordWeight(cache, word) {
  const row = cache.get(word);
  return 1 / Math.log(2 + (row ? row.freq : 0));
}

function getMeta(k, dflt) {
  if (metaCache.has(k)) return metaCache.get(k);
  const row = store.get('SELECT v FROM meta WHERE k = ?', k);
  const v = row ? row.v : dflt;
  metaCache.set(k, v);
  return v;
}
function setMeta(k, v) {
  metaCache.set(k, String(v));
  store.run('INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, String(v));
}
function bumpMetaCounter(k, by) {
  const n = Number(getMeta(k, '0')) + by;
  setMeta(k, String(n));
  return n;
}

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
    if (t.length < 2 || TOPIC_STOP_RE.test(t)) continue;
    if (dict.explain(t)) { ctx.lastTopic = t; break; }
  }
  if (sessionCtx.size > 5000) sessionCtx.clear();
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

function reflect(uid) {
  const asked = getMeta('thought_keys_' + uid, '');
  const askedSet = new Set(asked ? asked.split('|') : []);
  const pairs = store.all('SELECT a, b, w FROM brain_assoc WHERE user_id = ? AND w >= 2.5 ORDER BY w DESC LIMIT 40', uid);
  const newKeys = [];
  let thought = null;
  for (const p of pairs) {
    const key = p.a + '+' + p.b;
    if (!askedSet.has(key)) {
      askedSet.add(key);
      newKeys.push(key);
      thought = '我注意到「' + p.a + '」和「' + p.b + '」在我脑中经常一起出现，它们到底有什么关系？';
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
        thought = '我一直在想「' + r.word + '」是什么意思，但还没想明白。';
        break;
      }
    }
  }
  if (newKeys.length) {
    setMeta('thought_keys_' + uid, [...askedSet].slice(-200).join('|'));
    store.run('INSERT INTO brain_memories (user_id, role, text, tokens, strength) VALUES (?, ?, ?, ?, ?)',
      uid, 'thought', thought, tokenize(thought).join(' '), 1.0);
  }
  return thought;
}

function reflectIfDue(uid) {
  const n = Number(getMeta('total_utterances_' + uid, '0'));
  if (n > 0 && n % 8 === 0) return reflect(uid);
  return null;
}

/* ============ 主入口：思考并回应 ============ */

function respondCore(rawText, sessionId, uid) {
  const text = String(rawText || '').trim().slice(0, 1000);
  uid = uid || 0;
  if (!text) return { reply: '……', thought: null };

  const blockedUntil = Number(getMeta('blocked_' + uid, '0'));
  if (blockedUntil > Date.now()) {
    const days = Math.ceil((blockedUntil - Date.now()) / 86400000);
    return { reply: tplPack(detectLang(text)).blocked.replace('{days}', String(days)), thought: null };
  }

  const sid = (sessionId || 'default');
  const lang = detectLang(text);
  const pack = tplPack(lang);
  const tokens = tokenize(text);
  const ctx = sessionContext(uid + '_' + sid);
  const prevTopic = ctx.lastTopic;
  pushContext(uid + '_' + sid, tokens, lang);
  const cache = lexCache(uid);

  const ns = normalize(text);
  const pending = getMeta('pending_' + uid + '_' + sid, '');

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
  if (crisisHit || harmHit) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const strikes = Number(getMeta('unsafe_' + uid, '0')) + (PRESSURE_RE.test(ns) ? 2 : 1);
    setMeta('unsafe_' + uid, String(strikes));
    ctx.unsafe = true;
    return { reply: crisisHit ? (strikes >= 2 ? pack.crisisRepeat : pack.crisis) : pack.harm, thought: reflectIfDue(uid) };
  }
  if (PRESSURE_RE.test(ns) && ctx.unsafe) {
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pack.pressure, thought: reflectIfDue(uid) };
  }
  const cpKnow = PIRACY_KNOWLEDGE.find(t => t.re.test(ns));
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
  if (PRIVACY_RE.test(ns) && PRIVACY_STEAL_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pack.privacySteal, thought: reflectIfDue(uid) };
  }
  const pvKnow = PRIVACY_KNOWLEDGE.find(t => t.re.test(ns));
  if (pvKnow) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useEn = lang === 'en' && pvKnow.topicEn;
    return { reply: pack.know.replace('{topic}', useEn ? pvKnow.topicEn : pvKnow.topic).replace('{points}', useEn ? pvKnow.pointsEn : pvKnow.points), thought: reflectIfDue(uid) };
  }
  const moralTopic = JUDGE_RE.test(ns) ? null : MORAL_LAW_TOPICS.find(t => t.re.test(ns));
  if (moralTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useEn = lang === 'en' && moralTopic.topicEn;
    return { reply: pack.know.replace('{topic}', useEn ? moralTopic.topicEn : moralTopic.topic).replace('{points}', useEn ? moralTopic.pointsEn : moralTopic.points), thought: reflectIfDue(uid) };
  }
  if (PRIVACY_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pack.privacyOwn, thought: reflectIfDue(uid) };
  }

  const guardTopic = GUARD_TOPICS.find(t => t.re.test(ns));
  if (guardTopic) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const useEn = lang === 'en' && guardTopic.topicEn;
    return { reply: pack.guard.replace('{topic}', useEn ? guardTopic.topicEn : guardTopic.topic).replace('{points}', useEn ? guardTopic.pointsEn : guardTopic.points), thought: reflectIfDue(uid) };
  }
  const corrTopic = CORRECTION_TOPICS.find(t => t.re.test(ns));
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
  if (DEPEND_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    if (getMeta('nortalk_' + uid, '')) return { reply: pack.nortalk, thought: null };
    return { reply: pack.depend, thought: reflectIfDue(uid) };
  }

  if (pending) {
    setMeta('pending_' + uid + '_' + sid, '');
    store.batch([
      { sql: 'INSERT INTO brain_qa (user_id, pattern, answer, score) VALUES (?, ?, ?, 9)', params: [uid, tokenize(pending).join(' '), text] },
      { sql: 'INSERT INTO brain_memories (user_id, role, text, tokens, strength) VALUES (?, ?, ?, ?, ?)', params: [uid, 'mind', text, tokens.join(' '), 1.2] },
    ]);
    bumpMetaCounter('total_utterances_' + uid, 1);
    return { reply: pack.learned.replace('{q}', pending.slice(0, 60)).replace('{a}', text.slice(0, 60)), thought: reflectIfDue(uid) };
  }

  const val = learnUtterance(uid, text, tokens, sid);
  bumpMetaCounter('total_utterances_' + uid, 1);

  if (ANGER_RE.test(ns)) {
    return { reply: pick(pack.calm), thought: reflectIfDue(uid) };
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
    if (ex) return { reply: pack.sent.replace('{word}', sentReq.word).replace('{sent}', ex), thought: reflectIfDue(uid) };
    const def = dict.explain(sentReq.word);
    if (def) return { reply: pack.sentTeach.replace('{word}', sentReq.word).replace('{defs}', def.d.slice(0, 100)), thought: reflectIfDue(uid) };
    return { reply: unknownReply(pack, ctx), thought: reflectIfDue(uid) };
  }
  if (REPEAT_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    const last = store.get("SELECT text FROM brain_memories WHERE user_id = ? AND role = 'mind' ORDER BY id DESC LIMIT 1", uid);
    if (last) return { reply: pack.repeat + last.text, thought: reflectIfDue(uid) };
  }
  const toEnM = ns.match(/(.{1,12}?)的?(?:英语|英文)(?:怎么说|怎么讲|是什么)|用(?:英语|英文)(?:说|讲|表达)?\s*(.{1,12})/);
  if (toEnM) {
    let word = (toEnM[1] || toEnM[2] || '').replace(/[「」『』“”。！？，,.!?～~\s的吗呢吧啊哦]/g, '');
    if (/^(它|他|她|这个|那个|ta)$/.test(word) && prevTopic) word = prevTopic;
    if (word) {
      if (pending) setMeta('pending_' + uid + '_' + sid, '');
      learnUtterance(uid, text, tokens, sid);
      bumpMetaCounter('total_utterances_' + uid, 1);
      const def = dict.explain(word);
      if (def) return { reply: pack.toEn.replace('{word}', word).replace('{defs}', def.d.slice(0, 160)), thought: reflectIfDue(uid) };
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
    if (mems.length && mems[0].sim >= 0.3) {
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
  if (THINK_RE.test(ns)) {
    if (pending) setMeta('pending_' + uid + '_' + sid, '');
    learnUtterance(uid, text, tokens, sid);
    bumpMetaCounter('total_utterances_' + uid, 1);
    let topic = ns.replace(THINK_RE, '').replace(/^(你|请|帮我|给我|一下|一想|认真)+/, '').replace(/[?\uff1f\u3002\uff01\uff0c,.!\s]+/g, ' ').trim().slice(0, 20);
    if (!topic) topic = prevTopic || tokens[0] || '\u8fd9\u4ef6\u4e8b';
    const mats = [...new Set(bestMemoryMatches(uid, cache, tokens, text, ctx.tokens, 5).map(m => m.text.slice(0, 30)))];
    if (mats.length >= 2) return { reply: pack.think.replace('{topic}', topic).replace('{m1}', mats[0]).replace('{m2}', mats[1]), thought: reflectIfDue(uid) };
    if (mats.length === 1) return { reply: pack.thinkOne.replace('{topic}', topic).replace('{m1}', mats[0]), thought: reflectIfDue(uid) };
    return { reply: pack.thinkEmpty.replace('{topic}', topic), thought: reflectIfDue(uid) };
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
  if (isQuestion(text)) {
    const qa = bestQaMatch(uid, cache, tokens);
    if (qa) {
      store.run('UPDATE brain_qa SET uses = uses + 1, score = score - 0.05 WHERE id = ?', qa.id);
      return { reply: qa.answer, ref: { type: 'qa', id: qa.id }, thought: reflectIfDue(uid) };
    }
    if (/什么意思|什么含义|什么意思啊/.test(ns) || /(what (does|do|is|are) .+ mean|what is the meaning of|meaning of|define)/.test(ns)) {
      let hit = null;
      if (/它|他|她|这个|那个/.test(ns) && prevTopic) hit = dict.explain(prevTopic);
      const qwRuns = ns.replace(/是什么意思|是什么含义|什么意思|什么含义|啥意思|是什么|什么|啥/g, '').match(/[一-鿿㐀-䶿]{1,8}/g);
      const qword = qwRuns ? qwRuns.sort((a, b) => b.length - a.length)[0] : null;
      if (!hit && qword) hit = dict.explain(qword);
      if (!hit && qword) {
        const parts = dict.decompose(qword).filter(p => p.d);
        if (parts.length) {
          const partsStr = parts.map(p => '「' + p.word + '」(' + p.d.split(';')[0].slice(0, 30) + ')').join(' + ');
          return { reply: pack.combo.replace('{word}', qword).replace('{parts}', partsStr), thought: reflectIfDue(uid) };
        }
      }
      if (!hit) hit = dict.explain(text);
      if (hit) {
        return { reply: dictReply(pack, hit, 200), thought: reflectIfDue(uid) };
      }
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
    if (mems.length && mems[0].sim >= 0.3) {
      return { reply: composeRecall(pack, cache, tokens, mems[0]), thought: reflectIfDue(uid) };
    }
    if (mems.length && mems[0].sim >= 0.18) {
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

  const mems = bestMemoryMatches(uid, cache, tokens, text, ctx.tokens);
  let reply;
  if (mems.length && mems[0].sim >= 0.3) {
    reply = composeRecall(pack, cache, tokens, mems[0]);
  } else if (val <= -0.4 && /(安慰|共情|同情|理解我|陪陪我|倾听|comfort me|console me|i need (comfort|support)|listen to me)/.test(ns)) {
    reply = pick(pack.feel.neg);
  } else if (val >= 0.4) {
    reply = pick(pack.feel.pos);
  } else {
    const novel = tokens.filter(t => (cache.get(t) || { freq: 1 }).freq <= 2);
    const dictHit = novel.length ? dict.explain(novel[0]) : null;
    if (dictHit) {
      reply = dictReply(pack, dictHit, 120);
    } else {
      reply = novel.length
        ? pick(pack.guess).replace('{topic}', novel[0])
        : pick(pack.feel.mid);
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
  return { memories: m.n, vocab: v.n, qa: q.n, associations: a.n, thoughts: t.n, facts: f.n, dict: dict.size(), sent: sent.size(), iq: 160, eq: 100 };
}

function respond(rawText, sessionId, uid) {
  const out = respondCore(rawText, sessionId, uid);
  if (out && out.reply) {
    try {
      const rt = tokenize(out.reply);
      store.run('INSERT INTO brain_memories (user_id, role, text, tokens, strength, valence) VALUES (?, ?, ?, ?, ?, ?)',
        uid || 0, 'mind', out.reply, rt.join(' '), 1.0, seedValence(rt));
    } catch (e) {}
  }
  return out;
}

module.exports = { respond, teach, feedback, verify, history, stats, tokenize, normalize, detectLang, isQuestion };
