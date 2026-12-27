/* =========================================================
   心屿 · 恋爱依恋图鉴 — 内容与计分数据
   - 10 道情境题，覆盖 5 个关系维度
   - 每题选项同时携带：依恋焦虑(a)、依恋回避(v)、所属维度得分(f)
   - 所有文案与插画均为本项目原创
   ========================================================= */
(function () {
  'use strict';

  const BRAND = {
    name: '心屿',
    en: 'XINYU',
    slogan: '一座安放情绪的小岛',
    testName: '恋爱依恋图鉴',
    testEn: 'LOVE ATTACHMENT PORTRAIT',
    issue: 'VOL. 01',
  };

  const DIMENSIONS = [
    {
      key: 'security',
      name: '安全感',
      en: 'SECURITY',
      desc: '在关系里，你有多相信自己是值得被爱的、对方是可靠的。',
    },
    {
      key: 'emotion',
      name: '情绪弹性',
      en: 'RESILIENCE',
      desc: '面对冲突与情绪波动，你能多快稳住自己、回到沟通。',
    },
    {
      key: 'expression',
      name: '主动表达',
      en: 'EXPRESSION',
      desc: '你能不能直接说出需要，而不是让对方猜。',
    },
    {
      key: 'boundary',
      name: '亲密边界',
      en: 'BOUNDARY',
      desc: '你能否既享受亲密，也保有完整的自己。',
    },
    {
      key: 'commitment',
      name: '关系承诺',
      en: 'COMMITMENT',
      desc: '面对不确定和未来，你愿意投入多少信任与行动。',
    },
  ];

  const DIM_FEEDBACK = {
    security: {
      high: '你大多时候相信「我值得被爱」，不会因为一条迟回的消息，就否定整段关系。',
      mid: '你有时安心，有时也会被细节牵动；安全感很看对方当下的回应。',
      low: '你对关系的风吹草动很敏感，容易先想到「是不是我不够好」。',
    },
    emotion: {
      high: '情绪上来时，你仍能觉察自己、给彼此留出缓冲，再回到问题本身。',
      mid: '你多数时候能稳住，但被戳到在意点时，也可能会急起来，或突然冷下去。',
      low: '情绪一上来，你容易被淹没：要么急着讨个答案，要么干脆关机。',
    },
    expression: {
      high: '你愿意把「我想要什么」说清楚，不让爱变成一场猜谜。',
      mid: '你会表达，但有时也会绕个弯，先试探对方能不能懂。',
      low: '你常把需要咽回去，或用暗示代替开口，心里却默默期待对方猜到。',
    },
    boundary: {
      high: '你能享受两个人的亲密，也能安心过好一个人的时间。',
      mid: '你大体能保持自己的生活，只是在关系不稳时，容易把重心全挪过去。',
      low: '亲密和空间对你来说有点难平衡：要么靠得太满，要么干脆退回壳里。',
    },
    commitment: {
      high: '你愿意为「我们」投入，也能在不确定里，和对方一起商量下一步。',
      mid: '你期待长久，但心里总留着一手，怕投入太多会受伤。',
      low: '想到未来，你更容易先感到压力或怀疑，很难真正把自己交出去。',
    },
  };

  /* ---------------------------------------------------------
     题库：10 道情境题
     a: 依恋焦虑 0–3 ｜ v: 依恋回避 0–3 ｜ f: 所属维度 0–3
     --------------------------------------------------------- */
  const QUESTIONS = [
    {
      id: 1,
      dim: 'security',
      kicker: '消息迟迟没有回音',
      scenario: 'TA 说「晚点聊」，可三个小时过去，对话框还停在你的那句「好」。',
      prompt: '这段时间，你最可能的状态是？',
      options: [
        { text: '先忙自己的事，等 TA 空了自然会回。', a: 0, v: 0, f: 3 },
        { text: '会有点挂心，但顶多发一句「忙完记得吃饭」。', a: 1, v: 0, f: 2 },
        { text: '忍不住反复点开对话框，脑补是不是自己说错了话。', a: 3, v: 0, f: 0 },
        { text: '干脆把对话框删掉，告诉自己「我也没那么在意」。', a: 2, v: 3, f: 0 },
      ],
    },
    {
      id: 2,
      dim: 'emotion',
      kicker: '一场没忍住的争吵',
      scenario: '你们因为一件小事起了争执，TA 的语气让你觉得委屈。',
      prompt: '情绪上头的那一刻，你更可能？',
      options: [
        { text: '先深呼吸，告诉 TA：「我现在有点难受，能等会儿再聊吗？」', a: 0, v: 0, f: 3 },
        { text: '说一些重话刺回去，看 TA 是不是还在乎。', a: 3, v: 1, f: 0 },
        { text: '突然什么都不想说，转身离开，等自己冷静了再出现。', a: 1, v: 2, f: 2 },
        { text: '声音发抖，但还是把委屈一条条说清楚，希望马上解决。', a: 2, v: 0, f: 1 },
      ],
    },
    {
      id: 3,
      dim: 'expression',
      kicker: '想要多一点陪伴',
      scenario: '这周你过得有点累，很希望 TA 能多陪陪你。',
      prompt: '你通常会怎么让 TA 知道？',
      options: [
        { text: '先发一条仅 TA 可见的朋友圈，等 TA 主动来问。', a: 2, v: 1, f: 1 },
        { text: '直接说：「我最近有点累，今晚可以陪我待一会儿吗？」', a: 0, v: 0, f: 3 },
        { text: '算了，不说也没关系，我自己也能消化。', a: 1, v: 3, f: 0 },
        { text: '旁敲侧击：「某人最近好像很忙哦。」看 TA 能不能听懂。', a: 2, v: 0, f: 1 },
      ],
    },
    {
      id: 4,
      dim: 'boundary',
      kicker: '关系更进一步时',
      scenario: '相处一段时间后，TA 开始更频繁地分享日常，也期待你事事有回应。',
      prompt: '当亲密感越来越近，你的第一反应更接近？',
      options: [
        { text: '会有点想退后，觉得一个人的空间被挤压了。', a: 0, v: 3, f: 0 },
        { text: '很自然，我也愿意让 TA 走进我的生活。', a: 0, v: 0, f: 3 },
        { text: '既想靠近，又怕 TA 看到真实的我之后会离开。', a: 3, v: 2, f: 1 },
        { text: '开心，但也提醒自己别太依赖，留一点余地。', a: 0, v: 1, f: 2 },
      ],
    },
    {
      id: 5,
      dim: 'commitment',
      kicker: '聊到「以后」的时候',
      scenario: 'TA 在聊天时提到「以后我们一起去……」的打算。',
      prompt: '听到关于「以后」的话题，你心里更常冒出哪个念头？',
      options: [
        { text: '开心归开心，但会提醒自己：没到最后，别太当真。', a: 1, v: 2, f: 1 },
        { text: '下意识想岔开话题，觉得聊太远有点窒息。', a: 0, v: 3, f: 0 },
        { text: '很期待，也会认真和 TA 一起商量未来的样子。', a: 0, v: 0, f: 3 },
        { text: '会突然紧张，想着「万一走不到最后怎么办」。', a: 3, v: 0, f: 1 },
      ],
    },
    {
      id: 6,
      dim: 'emotion',
      kicker: 'TA 情绪低落时',
      scenario: 'TA 今天状态很差，窝在沙发上一言不发。',
      prompt: '你更可能怎么做？',
      options: [
        { text: '一边照顾 TA，一边忍不住想：是不是我哪里做得不好？', a: 3, v: 0, f: 1 },
        { text: '给 TA 倒杯水、留出空间，过一会儿再看看情况。', a: 0, v: 1, f: 2 },
        { text: '不知道该做什么，干脆假装没看见，等 TA 自己好起来。', a: 1, v: 3, f: 0 },
        { text: '坐在 TA 身边，轻声问：「想说说吗？不想说，我陪着你也行。」', a: 0, v: 0, f: 3 },
      ],
    },
    {
      id: 7,
      dim: 'security',
      kicker: 'TA 和一位新朋友聊得很开心',
      scenario: '你看到 TA 和一位新朋友聊得很开心，对方看起来和 TA 很合拍。',
      prompt: '你的第一反应更接近？',
      options: [
        { text: '立刻在心里拉开距离：「果然谁都靠不住。」', a: 2, v: 3, f: 0 },
        { text: '觉得 TA 有自己的社交很正常，我也忙自己的事。', a: 0, v: 1, f: 2 },
        { text: '表面说「没事」，回去却越想越不安，忍不住翻看 TA 的动态。', a: 3, v: 1, f: 0 },
        { text: '可能会有点在意，但会找个轻松的时机和 TA 聊聊我的感受。', a: 1, v: 0, f: 3 },
      ],
    },
    {
      id: 8,
      dim: 'expression',
      kicker: '那句没说出口的「有点想你」',
      scenario: '你其实很希望 TA 主动来找你，对话框里的那句「在干嘛」删删改改了好几次。',
      prompt: '最后，你更可能？',
      options: [
        { text: '发一条模棱两可的动态，等 TA 来问「怎么了」。', a: 3, v: 1, f: 1 },
        { text: '删掉所有草稿，告诉自己「没必要，我也没那么需要谁」。', a: 1, v: 3, f: 0 },
        { text: '直接发出去：「在干嘛？有点想你。」', a: 1, v: 0, f: 3 },
        { text: '把手机扣在桌上，想「如果 TA 在乎，就应该主动找我」。', a: 3, v: 2, f: 0 },
      ],
    },
    {
      id: 9,
      dim: 'boundary',
      kicker: '一个人的周末',
      scenario: 'TA 这周末要加班，你突然多出一整天空闲。',
      prompt: '你会怎么度过？',
      options: [
        { text: '会有点失落，但也能找到事情做，只是忍不住等 TA 的消息。', a: 2, v: 0, f: 2 },
        { text: '推掉自己的安排，随时待命，只要 TA 一有空就能找到我。', a: 3, v: 0, f: 0 },
        { text: '太自在了一整天，甚至有点不想回应 TA 晚上的消息。', a: 0, v: 3, f: 1 },
        { text: '正好安排自己喜欢的事，晚上再和 TA 分享今天的趣事。', a: 0, v: 0, f: 3 },
      ],
    },
    {
      id: 10,
      dim: 'commitment',
      kicker: '当关系遇到瓶颈',
      scenario: '你们最近频繁因为小事摩擦，TA 说：「也许我们需要冷静想一想。」',
      prompt: '听到这句话，你脑海里最先浮现的是？',
      options: [
        { text: '「是不是要结束了？我要做点什么，才能让 TA 别离开？」', a: 3, v: 0, f: 1 },
        { text: '「有问题就一起面对，我们可以先各自冷静，再约时间好好聊。」', a: 0, v: 0, f: 3 },
        { text: '不太想聊，觉得给彼此一点空间，过阵子自然就好了。', a: 0, v: 2, f: 1 },
        { text: '「那就这样吧，反正再努力也没用。」', a: 2, v: 3, f: 0 },
      ],
    },
  ];

  /* ---------------------------------------------------------
     四种依恋姿态
     --------------------------------------------------------- */
  const TYPES = {
    secure: {
      id: 'secure',
      order: 1,
      name: '安全型',
      en: 'SECURE',
      code: 'THE ANCHOR',
      title: '稳稳去爱',
      tagline: '你相信爱，也相信自己值得被爱。',
      keywords: ['松弛感', '情绪稳定', '边界清晰'],
      theme: {
        color: '#2F6F5E',
        dark: '#1E5145',
        soft: '#DCEAE2',
        tint: '#EEF5F0',
        bright: '#8FD4B6',
        accent: '#F3C65A',
      },
      summary:
        '你在亲密关系里有一种难得的松弛感：享受靠近，也尊重距离；愿意付出，却不靠牺牲来换取爱。你不是没受过伤，而是知道安全感可以由两个人一起建。',
      narrative: [
        '你对关系的默认预期是善意的。对方晚回消息，你会惦记，但不太会立刻把它解读成「不爱了」；发生争执，你也会难受，却依然相信问题可以一起解决。',
        '你既能给出温度，也守得住自己。你不会因为恋爱就放弃全部生活，也不会用冷漠来证明独立。这种「我可以靠近你，也可以做我自己」的能力，让你成为关系里的稳定器。',
      ],
      strengths: [
        {
          title: '稳稳接住情绪',
          desc: '你允许对方有低落和沉默，不急着纠正，也不急着把责任揽到自己身上。',
        },
        {
          title: '把问题说成需求',
          desc: '你更常说「我希望……」，而不是「你总是……」，这让沟通更容易落在解决问题上。',
        },
        {
          title: '亲密而不吞没',
          desc: '你能投入关系，也保有自己的节奏与空间，不会把爱变成彼此的消耗。',
        },
      ],
      cautions: [
        {
          title: '别把「懂事」变成习惯性退让',
          desc: '你擅长体谅，但体谅不等于没有底线。偶尔的不满，也值得被认真说出来。',
        },
        {
          title: '警惕「拯救者」的位置',
          desc: '你可以陪伴一个正在成长的人，但不必为对方的全部情绪和人生负责。',
        },
        {
          title: '安全型也会不安',
          desc: '状态不好时想被抱一抱、被确认，并不代表你「退步」了，那只是需要。',
        },
      ],
      advice: [
        {
          title: '把体谅换成一句真话',
          desc: '下次想说「没事，我可以」时，先停三秒，问问自己：我是真的可以，还是只是不想麻烦 TA？',
        },
        {
          title: '主动邀请对方靠近',
          desc: '你不需要总是做更稳的那一个。偶尔说一句「今天换你哄哄我」，也是在教对方如何爱你。',
        },
        {
          title: '一起复盘一次小摩擦',
          desc: '找一个平静的晚上，各说一件「希望你下次可以……」的小事，让安全感继续长出来。',
        },
      ],
      partnerTitle: '和这样的你相处，请记住',
      partnerTips: [
        '你的稳定不是「不会受伤」，而是受伤后仍愿意沟通——请记得回应这份信任。',
        '你需要的是被认真对待的沟通，而不是被敷衍的「好好好」。',
        '给你空间，也给你明确的回应；你不需要被时刻看管，只需要知道对方在。',
      ],
      quote: '爱不是抓紧，而是我伸出手时，知道你不会轻易放开。',
      bestMatches: [
        {
          type: 'anxious',
          note: '你的稳定回应，能慢慢托住 TA 的不安；记得别让自己成为唯一的情绪支柱。',
        },
        {
          type: 'avoidant',
          note: '你的边界感让 TA 放下防备；别急着把 TA 的慢热，误解成不在乎。',
        },
      ],
      watchOut: {
        type: 'fearful',
        note: '你们都看重关系，但对方的推拉容易消耗你的稳定；清晰边界比一味包容更重要。',
      },
    },

    anxious: {
      id: 'anxious',
      order: 2,
      name: '焦虑型',
      en: 'ANXIOUS',
      code: 'THE SEEKER',
      title: '用力靠近',
      tagline: '你爱得很满，也很容易在风里慌。',
      keywords: ['高敏感', '重回应', '全情投入'],
      theme: {
        color: '#E4553F',
        dark: '#B43A2B',
        soft: '#FFDCD2',
        tint: '#FFF1EC',
        bright: '#FF917D',
        accent: '#F3C65A',
      },
      summary:
        '你对关系的风吹草动格外敏锐，一点冷淡都能被你捕捉到。你渴望确定的回应，愿意为爱付出很多；只是有时太急着确认「我是不是还被爱着」，反而让自己更累。',
      narrative: [
        '你像一台高精度雷达，能捕捉到语气里 0.5 秒的停顿、标点里少掉的波浪号。你爱得热烈而投入，也正因为太在乎，才容易在对方稍微退后时，脑补出一整部失去的剧本。',
        '你的不安很少是「无理取闹」，它往往来自一个很深的愿望：希望自己在对方心里是重要的、唯一的、不会被轻易替换的。只是当你用追问、试探或付出来换安心时，短期得到了回应，长期却可能让彼此都喘不过气。',
      ],
      strengths: [
        {
          title: '爱得投入而真诚',
          desc: '你一旦认定，就愿意把时间、心思和温柔大量地给出去，让对方真切感到被重视。',
        },
        {
          title: '情绪雷达很灵敏',
          desc: '你能很快察觉对方的状态变化，也常常是关系里最先伸出手的那个人。',
        },
        {
          title: '修复意愿很强',
          desc: '你不怕谈问题，愿意为了关系更好而主动沟通、道歉和调整。',
        },
      ],
      cautions: [
        {
          title: '把「没秒回」当成「不爱了」',
          desc: '不安上来时，大脑会自动补全最坏的剧本，但那只是恐惧，不是事实。',
        },
        {
          title: '用试探代替询问',
          desc: '发仅 TA 可见的动态、故意冷一下、说反话……这些测试会让对方更累，也让你更难安心。',
        },
        {
          title: '过度付出后委屈',
          desc: '你常常先给很多，再默默期待等价回报；没说出口的期待，最容易变成失望。',
        },
      ],
      advice: [
        {
          title: '给不安一个「延迟十分钟」',
          desc: '很想追问或试探时，先去做一件能占据感官的小事：洗把脸、下楼走一圈、给朋友发条消息。等情绪从 10 分降到 6 分，再决定怎么开口。',
        },
        {
          title: '用「我」开头，替代「你是不是」',
          desc: '把「你是不是不爱我了」换成「你刚刚回得很短，我有点不安，可以抱抱我吗？」前者在审问，后者在邀请。',
        },
        {
          title: '把安全感存进「自己的账户」',
          desc: '每周留两件只属于你的事：运动、见朋友、学点东西。当生活不只围着关系转，回应就不再是唯一的氧气。',
        },
      ],
      partnerTitle: '和这样的你相处，请记住',
      partnerTips: [
        '先回应情绪，再解释事实。「我在，别担心」比长篇大论更有效。',
        '主动报备、说到做到，比偶尔的盛大浪漫更能让 TA 安心。',
        '别用失联、冷暴力或「随便你」来惩罚 TA，那会把 TA 直接推入最深的恐惧。',
      ],
      quote: '我不是想控制你，我只是太害怕，自己不够重要。',
      bestMatches: [
        {
          type: 'secure',
          note: '你的投入遇上 TA 的稳定，会体验到「被回应，但不必用力抓住」的安心。',
        },
      ],
      watchOut: {
        type: 'avoidant',
        note: '你越追问，TA 越退后；TA 越沉默，你越不安——很容易进入「追逃循环」。先稳住自己，再谈靠近。',
      },
    },

    avoidant: {
      id: 'avoidant',
      order: 3,
      name: '回避型',
      en: 'AVOIDANT',
      code: 'THE LONE WOLF',
      title: '先躲一步',
      tagline: '你不是不需要爱，只是习惯了自己扛。',
      keywords: ['独立清醒', '需要空间', '慢热防御'],
      theme: {
        color: '#33558F',
        dark: '#243E6B',
        soft: '#DDE7F7',
        tint: '#EFF4FC',
        bright: '#93B8FF',
        accent: '#F3C65A',
      },
      summary:
        '你习惯把心事收好，把「我没事」挂在嘴边。亲密到一定程度时，你会本能地想退一步——不是不在乎，而是太害怕失去自主，或者不知道该怎么安放别人的期待。',
      narrative: [
        '你看起来很稳，甚至有点酷。遇事第一反应是自己解决，难过也不想麻烦别人。别人靠近时，你不是没有心动，只是身体里会响起一个很小的警报：再近一点，会不会就没有退路了？',
        '你常常把「需要」翻译成「没必要」。不是你真的不需要陪伴，而是很早以前你就学会了：不期待，就不会失望；不求人，就不会被拒绝。可是当关系只剩下「我自己也可以」，你也会在某个深夜，悄悄觉得有点孤单。',
      ],
      strengths: [
        {
          title: '独立且有主见',
          desc: '你有自己的节奏和世界，不会因为恋爱就丢掉判断力，也能给对方留出空间。',
        },
        {
          title: '危机里很冷静',
          desc: '当关系或生活出现难题，你往往是最能稳住局面、找到办法的那个人。',
        },
        {
          title: '尊重边界',
          desc: '你天然懂得「每个人都是独立的个体」，不会用爱之名去捆绑或控制对方。',
        },
      ],
      cautions: [
        {
          title: '把「需要空间」用成消失',
          desc: '不回消息、突然冷淡、拒绝沟通，不是边界，而是把对方关在门外。',
        },
        {
          title: '默默扣分',
          desc: '你很少当场表达不满，却会在心里一点点减分，直到某天突然说「算了吧」。',
        },
        {
          title: '用「我不需要」保护自己',
          desc: '当你把独立当成盔甲，也会顺手挡住那些本来可以接住你的手。',
        },
      ],
      advice: [
        {
          title: '离开前，留一句「我还会回来」',
          desc: '需要独处时，别直接消失。告诉对方：「我现在脑子有点乱，想自己待两小时，不是不想理你，我晚点回来找你。」',
        },
        {
          title: '每天说一个很小的需要',
          desc: '从「帮我带杯咖啡」「今晚想安静抱一会儿」开始，练习让别人参与你的生活。需要不是软弱，是连接的入口。',
        },
        {
          title: '把扣分改成当场提问',
          desc: '当对方做了让你不舒服的事，试着在 24 小时内说：「刚刚那样我有点不舒服，我们聊聊？」别让小事在心里发酵成判决。',
        },
      ],
      partnerTitle: '和这样的你相处，请记住',
      partnerTips: [
        '给空间，但要有明确的「回来时间」。TA 需要的不是被放养，而是知道退后一步不会失去你。',
        '别追问「你到底怎么想的」，换成「你慢慢想，想好了告诉我，我都在」。',
        '看见 TA 那些很小的主动——主动发消息、主动分享、主动靠近——并及时肯定。',
      ],
      quote: '我不是不在乎，我只是还没学会，怎么安心地被人抱住。',
      bestMatches: [
        {
          type: 'secure',
          note: 'TA 的稳定和边界感不会逼你，却会持续而温和地在门口等你，让你慢慢敢走出来。',
        },
      ],
      watchOut: {
        type: 'anxious',
        note: 'TA 越靠近，你越想逃；你越沉默，TA 越恐慌——容易陷入「追逃循环」。给彼此节奏，比争论谁更爱谁更重要。',
      },
    },

    fearful: {
      id: 'fearful',
      order: 4,
      name: '恐惧型',
      en: 'FEARFUL',
      code: 'THE TIDE',
      title: '进退之间',
      tagline: '你想靠近，又怕靠得太近会受伤。',
      keywords: ['矛盾拉扯', '高敏易伤', '渴望又防备'],
      theme: {
        color: '#6E4174',
        dark: '#4F2C55',
        soft: '#EEDCF0',
        tint: '#F7EEF8',
        bright: '#D9A2E0',
        accent: '#FF9A6C',
      },
      summary:
        '你心里同时住着「好想被爱」和「别太相信」。关系近了你怕失去，远了你又难过；于是常常在靠近和推开之间来回。这不是矫情，而是过去的经验在替你防御。',
      narrative: [
        '你对亲密有很深的渴望，也有很深的警惕。别人对你冷，你会难过；别人对你太好，你又会忍不住想：这份好能持续多久？我是不是配得上？于是你一边伸手，一边准备随时把手收回来。',
        '你的推拉不是想玩弄谁，而是两种恐惧在同时拉扯：怕被抛弃，也怕被看穿。很多时候，你推开的是你最想靠近的人。看见这一点，不是自责的开始，而是你不再被旧模式牵着走的起点。',
      ],
      strengths: [
        {
          title: '共情力很深',
          desc: '你受过伤，所以格外懂得别人的脆弱。当你感到安全，你的体贴会让人被深深理解。',
        },
        {
          title: '对关系有洞察',
          desc: '你能敏锐察觉关系里的暗流，也很愿意反思自己，拥有很强的成长意愿。',
        },
        {
          title: '爱得认真',
          desc: '一旦确认安全，你的投入、忠诚和珍惜会非常深，不轻易敷衍一段关系。',
        },
      ],
      cautions: [
        {
          title: '用推开测试「你会不会走」',
          desc: '故意冷落、提分手、说反话……你在等对方证明不会离开，但测试往往只会把人推远。',
        },
        {
          title: '先发制人地抽离',
          desc: '在对方可能伤害你之前，你先收回感情，好像这样就不会痛；但你也同时失去了被好好爱的机会。',
        },
        {
          title: '只盯着没做到的那 10%',
          desc: '你容易忽略对方已经给出的 90%，反复确认那些不够完美的细节，于是始终无法真正安心。',
        },
      ],
      advice: [
        {
          title: '给「想逃 / 想抓紧」的冲动命名',
          desc: '当情绪涌上来，先在心里说一句：「哦，我的害怕又来了。」只是看见它，不立刻照着它做，你就已经多了一个选择。',
        },
        {
          title: '从「小剂量坦诚」开始',
          desc: '不用一次交出全部脆弱。先说一句「我刚刚有点没安全感，但我不需要你马上解决，抱一下就好」，让真实被接住一次。',
        },
        {
          title: '选一个「可预测」的人练习',
          desc: '比起忽冷忽热、让你猜来猜去的关系，稳定、说到做到、愿意沟通的人，才是你练习安全感的合适土壤。',
        },
      ],
      partnerTitle: '和这样的你相处，请记住',
      partnerTips: [
        '稳定比热烈更重要。说到做到、情绪可预测，会让 TA 一点点放下戒备。',
        '当 TA 推开你时，别立刻转身走。可以温和而坚定地说：「我知道你现在害怕，我不走，等你准备好我们再聊。」',
        '别用忽冷忽热来「治」TA，那只会印证 TA 心里最深的恐惧。',
      ],
      quote: '我最想靠近的人，往往也是我最想逃开的人。',
      bestMatches: [
        {
          type: 'secure',
          note: 'TA 的稳定、耐心和清晰边界，是你练习「靠近也不会受伤」的最佳土壤。',
        },
      ],
      watchOut: {
        type: 'fearful',
        note: '两个人都渴望又防备，很容易互相触发。除非双方都有很强的觉察和修复意愿，否则容易把爱谈成消耗。',
      },
    },
  };

  const TYPE_ORDER = ['secure', 'anxious', 'avoidant', 'fearful'];

  /* ---------------------------------------------------------
     原创 SVG 插画（透明底，420 × 360）
     --------------------------------------------------------- */
  const ART = {
    secure: `
<svg viewBox="0 0 420 360" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="322" cy="78" r="44" fill="#F3C65A" stroke="#241B22" stroke-width="5"/>
  <g stroke="#241B22" stroke-width="5" stroke-linecap="round">
    <path d="M322 12v11"/><path d="M375 32l-8 9"/><path d="M388 82h-11"/><path d="M368 130l-8-7"/>
  </g>
  <path d="M52 78q10-11 20 0q10-11 20 0" stroke="#241B22" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M262 50q7-8 14 0q7-8 14 0" stroke="#241B22" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M16 318C74 278 140 280 198 298C260 272 334 276 404 308V350H16V318Z" fill="#2F6F5E" stroke="#241B22" stroke-width="5" stroke-linejoin="round"/>
  <path d="M340 300c2-34 1-60-3-86" stroke="#241B22" stroke-width="7" stroke-linecap="round"/>
  <path d="M338 238c-23-8-31-26-25-44c20 0 32 13 33 31" fill="#7FA891" stroke="#241B22" stroke-width="5" stroke-linejoin="round"/>
  <path d="M338 250c21-10 27-30 19-47c-19 2-29 15-28 33" fill="#7FA891" stroke="#241B22" stroke-width="5" stroke-linejoin="round"/>
  <path d="M338 218c-9-19-2-38 15-48c11 15 10 35-4 47" fill="#A9C9B3" stroke="#241B22" stroke-width="5" stroke-linejoin="round"/>
  <g>
    <circle cx="252" cy="112" r="13" fill="#241B22"/>
    <path d="M205 184c-12 12-21 34-26 62l-13 48c-3 11 4 17 15 17h63c11 0 18-6 15-17l-15-49c-6-28-15-48-27-61z" fill="#FFD8C9" stroke="#241B22" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="222" cy="150" r="34" fill="#FFE7D2" stroke="#241B22" stroke-width="5"/>
    <path d="M187 150c-2-25 13-43 36-43c22 0 36 17 34 43c-8-14-20-20-36-20c-16 0-27 7-34 20z" fill="#241B22"/>
    <circle cx="212" cy="153" r="3.6" fill="#241B22"/><circle cx="234" cy="153" r="3.6" fill="#241B22"/>
    <path d="M216 164q7 7 14 0" stroke="#241B22" stroke-width="3.8" stroke-linecap="round"/>
    <ellipse cx="203" cy="162" rx="6" ry="3.5" fill="#F15B4A" opacity=".6"/><ellipse cx="243" cy="162" rx="6" ry="3.5" fill="#F15B4A" opacity=".6"/>
  </g>
  <g>
    <path d="M128 154c-13 14-22 38-28 70l-12 48c-3 11 4 17 15 17h78c11 0 18-6 15-17l-12-48c-6-32-14-56-27-70z" fill="#FFF8EC" stroke="#241B22" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="146" cy="120" r="38" fill="#FFE7D2" stroke="#241B22" stroke-width="5"/>
    <path d="M106 121c-2-33 16-55 42-55c25 0 42 21 40 55c-10-17-23-25-41-25c-17 0-31 8-41 25z" fill="#241B22"/>
    <circle cx="134" cy="124" r="3.8" fill="#241B22"/><circle cx="159" cy="124" r="3.8" fill="#241B22"/>
    <path d="M138 137q9 9 18 0" stroke="#241B22" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="124" cy="134" rx="7" ry="4" fill="#F15B4A" opacity=".6"/><ellipse cx="170" cy="134" rx="7" ry="4" fill="#F15B4A" opacity=".6"/>
  </g>
  <path d="M176 197c16 10 29 27 36 45" stroke="#241B22" stroke-width="13" stroke-linecap="round"/>
  <path d="M176 197c16 10 29 27 36 45" stroke="#FFF8EC" stroke-width="7" stroke-linecap="round"/>
  <path d="M258 208c-10 14-25 25-46 34" stroke="#241B22" stroke-width="13" stroke-linecap="round"/>
  <path d="M258 208c-10 14-25 25-46 34" stroke="#FFD8C9" stroke-width="7" stroke-linecap="round"/>
  <path d="M211 232c-3-7-13-5-13 3c0 8 13 15 13 15s13-7 13-15c0-8-10-10-13-3z" fill="#F15B4A" stroke="#241B22" stroke-width="3.6" stroke-linejoin="round"/>
  <g stroke="#241B22" stroke-width="4" stroke-linecap="round">
    <path d="M74 318c0-8 2-13 5-18"/><path d="M84 320c1-7 4-11 8-14"/>
    <path d="M286 306c0-8 2-13 5-18"/><path d="M296 308c1-7 4-11 8-14"/>
  </g>
  <circle cx="54" cy="290" r="8" fill="#F3C65A" stroke="#241B22" stroke-width="4"/>
  <circle cx="272" cy="282" r="7" fill="#FFD8C9" stroke="#241B22" stroke-width="4"/>
  <path d="M74 138c-4-9-17-6-17 4c0 10 17 19 17 19s17-9 17-19c0-10-13-13-17-4z" fill="#F15B4A" stroke="#241B22" stroke-width="4" transform="rotate(-12 74 150)"/>
  <path d="M116 188c-2-5-10-4-10 2c0 6 10 12 10 12s10-6 10-12c0-6-8-7-10-2z" fill="#F3C65A" stroke="#241B22" stroke-width="3" transform="rotate(10 116 195)"/>
</svg>`,

    anxious: `
<svg viewBox="0 0 420 360" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="338" cy="86" r="50" fill="#F3C65A" stroke="#241B22" stroke-width="5"/>
  <g stroke="#241B22" stroke-width="5" stroke-linecap="round">
    <path d="M338 20v10"/><path d="M390 44l-8 8"/><path d="M401 96h-11"/>
  </g>
  <path d="M16 318c64-38 134-36 196-16c64-26 132-22 194 10v38H16V318Z" fill="#F3C65A" stroke="#241B22" stroke-width="5" stroke-linejoin="round"/>
  <g transform="rotate(8 274 130)">
    <path d="M0 64C-14 46-66 16-66-22C-66-50-44-64-25-59C-11-56 0-44 0-32C0-44 11-56 25-59C44-64 66-50 66-22C66 16 14 46 0 64Z" fill="#F15B4A" stroke="#241B22" stroke-width="5" stroke-linejoin="round" transform="translate(274 128)"/>
    <path d="M-40-26c4-12 15-19 28-18" stroke="#FFF8EC" stroke-width="6" stroke-linecap="round" transform="translate(274 128)"/>
  </g>
  <path d="M282 210c-8 34-26 50-56 68" stroke="#241B22" stroke-width="4.5" stroke-linecap="round"/>
  <g>
    <circle cx="114" cy="128" r="16" fill="#241B22"/>
    <path d="M96 306c-6-48 6-102 42-118c32-14 56 14 60 50l8 68z" fill="#FFF8EC" stroke="#241B22" stroke-width="5" stroke-linejoin="round"/>
    <path d="M122 206c20-8 44-6 66 6" stroke="#F15B4A" stroke-width="12" stroke-linecap="round"/>
    <path d="M122 206c20-8 44-6 66 6" stroke="#F15B4A" stroke-width="12" stroke-linecap="round" opacity=".25"/>
    <circle cx="152" cy="148" r="38" fill="#FFE7D2" stroke="#241B22" stroke-width="5"/>
    <path d="M113 148c-3-34 17-55 43-53c27 2 41 26 35 57c-9-18-24-28-44-27c-10 1-24 9-34 23z" fill="#241B22"/>
    <circle cx="158" cy="149" r="4.2" fill="#241B22"/><circle cx="181" cy="146" r="4.2" fill="#241B22"/>
    <path d="M151 135q8-5 16-1" stroke="#241B22" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M175 132q7-4 14 1" stroke="#241B22" stroke-width="3.5" stroke-linecap="round"/>
    <ellipse cx="169" cy="165" rx="4.5" ry="5.5" fill="#241B22"/>
    <ellipse cx="137" cy="160" rx="7" ry="4" fill="#F15B4A" opacity=".6"/><ellipse cx="187" cy="158" rx="7" ry="4" fill="#F15B4A" opacity=".6"/>
  </g>
  <path d="M190 230c20 10 36 24 42 44" stroke="#241B22" stroke-width="13" stroke-linecap="round"/>
  <path d="M190 230c20 10 36 24 42 44" stroke="#FFF8EC" stroke-width="7" stroke-linecap="round"/>
  <circle cx="233" cy="277" r="8" fill="#FFE7D2" stroke="#241B22" stroke-width="4"/>
  <g>
    <rect x="34" y="58" width="76" height="48" rx="24" fill="#FFF8EC" stroke="#241B22" stroke-width="5"/>
    <path d="M72 104l-7 15l20-12" fill="#FFF8EC" stroke="#241B22" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="57" cy="82" r="4.2" fill="#241B22"/><circle cx="72" cy="82" r="4.2" fill="#241B22"/><circle cx="87" cy="82" r="4.2" fill="#241B22"/>
  </g>
  <g stroke="#241B22" stroke-width="4" stroke-linecap="round">
    <path d="M22 164q14-8 28-2"/><path d="M14 190q20-10 38-2"/><path d="M30 214q12-6 24-2"/>
  </g>
  <g stroke="#241B22" stroke-width="4" stroke-linecap="round">
    <path d="M340 86l15-12"/><path d="M348 114l18 3"/><path d="M362 46l9-13"/>
  </g>
  <path d="M64 286c-4-8-15-6-15 3c0 8 15 16 15 16s15-8 15-16c0-9-11-11-15-3z" fill="#FFF8EC" stroke="#241B22" stroke-width="3.6" transform="rotate(-14 64 296)"/>
  <g stroke="#241B22" stroke-width="4" stroke-linecap="round">
    <path d="M302 322c0-8 2-13 5-18"/><path d="M312 324c1-7 4-11 8-14"/>
  </g>
</svg>`,

    avoidant: `
<svg viewBox="0 0 420 360" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <g fill="#F3C65A" stroke="#241B22" stroke-width="4" stroke-linejoin="round">
    <path d="M44 62l4 11l11 4l-11 4l-4 11l-4-11l-11-4l11-4z"/>
    <path d="M368 46l3 8l8 3l-8 3l-3 8l-3-8l-8-3l8-3z"/>
    <path d="M32 222l3 8l8 3l-8 3l-3 8l-3-8l-8-3l8-3z"/>
  </g>
  <circle cx="70" cy="136" r="5" fill="#33558F"/>
  <circle cx="356" cy="272" r="5" fill="#33558F"/>
  <circle cx="378" cy="126" r="6" fill="#F3C65A" stroke="#241B22" stroke-width="3.5"/>
  <path d="M16 316c66-28 132-28 194-8c64-22 132-24 194 6v40H16V316Z" fill="#33558F" stroke="#241B22" stroke-width="5" stroke-linejoin="round"/>
  <circle cx="198" cy="180" r="132" fill="#FFF8EC" stroke="#241B22" stroke-width="5"/>
  <circle cx="198" cy="180" r="112" fill="#EFF4FC" stroke="#241B22" stroke-width="4"/>
  <path d="M128 104a98 98 0 0 1 44-26" stroke="#FFF8EC" stroke-width="7" stroke-linecap="round"/>
  <path d="M258 88a86 86 0 0 1 24 30" stroke="#FFF8EC" stroke-width="6" stroke-linecap="round"/>
  <path d="M120 272h156" stroke="#241B22" stroke-width="4" stroke-linecap="round" opacity=".35"/>
  <g>
    <path d="M162 272c-16-8-28-30-24-52c4-18 20-24 34-20c10-14 36-16 52-2c18 16 26 46 30 74z" fill="#FFF8EC" stroke="#241B22" stroke-width="5" stroke-linejoin="round"/>
    <path d="M160 260c-8-20-12-38-4-50" stroke="#241B22" stroke-width="4" stroke-linecap="round"/>
    <path d="M172 280c0-26 2-48 12-64" stroke="#241B22" stroke-width="4" stroke-linecap="round"/>
    <rect x="180" y="236" width="50" height="36" rx="9" fill="#DDE7F7" stroke="#241B22" stroke-width="5" transform="rotate(-8 205 254)"/>
    <path d="M207 260c-2-6-11-4-11 2c0 7 11 13 11 13s11-6 11-13c0-6-9-8-11-2z" fill="#F15B4A" transform="rotate(-8 207 262)"/>
    <circle cx="208" cy="170" r="34" fill="#FFE7D2" stroke="#241B22" stroke-width="5"/>
    <path d="M174 170c-2-26 14-44 36-44c22 0 37 17 35 44c-9-13-21-19-36-19c-15 0-27 6-35 19z" fill="#241B22"/>
    <circle cx="236" cy="136" r="12" fill="#241B22"/>
    <path d="M195 172q6 5 12 0" stroke="#241B22" stroke-width="3.8" stroke-linecap="round"/>
    <path d="M217 172q6 5 12 0" stroke="#241B22" stroke-width="3.8" stroke-linecap="round"/>
    <path d="M205 187q7 4 14 0" stroke="#241B22" stroke-width="3.6" stroke-linecap="round"/>
    <ellipse cx="187" cy="182" rx="6" ry="3.5" fill="#F15B4A" opacity=".55"/><ellipse cx="234" cy="182" rx="6" ry="3.5" fill="#F15B4A" opacity=".55"/>
    <path d="M174 168c-4-34 18-58 44-54c24 4 36 30 30 58" stroke="#241B22" stroke-width="7" stroke-linecap="round"/>
    <rect x="163" y="156" width="19" height="31" rx="9" fill="#F3C65A" stroke="#241B22" stroke-width="4.5"/>
    <rect x="236" y="153" width="19" height="31" rx="9" fill="#F3C65A" stroke="#241B22" stroke-width="4.5"/>
    <path d="M232 228c-12 12-26 20-42 24" stroke="#241B22" stroke-width="13" stroke-linecap="round"/>
    <path d="M232 228c-12 12-26 20-42 24" stroke="#FFF8EC" stroke-width="7" stroke-linecap="round"/>
  </g>
  <path d="M132 84c-10 8-18 18-24 30" stroke="#FFF8EC" stroke-width="5" stroke-linecap="round" opacity=".8"/>
  <g>
    <path d="M368 190c-6-13-25-9-25 6c0 15 25 29 25 29s25-14 25-29c0-15-19-19-25-6z" fill="#F15B4A" stroke="#241B22" stroke-width="5" stroke-linejoin="round" transform="translate(-10 0)"/>
    <rect x="336" y="132" width="62" height="40" rx="20" fill="#FFF8EC" stroke="#241B22" stroke-width="4.5"/>
    <path d="M356 170l-2 12l15-10" fill="#FFF8EC" stroke="#241B22" stroke-width="4.5" stroke-linejoin="round"/>
    <circle cx="354" cy="152" r="3.6" fill="#241B22"/><circle cx="367" cy="152" r="3.6" fill="#241B22"/><circle cx="380" cy="152" r="3.6" fill="#241B22"/>
  </g>
  <g stroke="#241B22" stroke-width="4" stroke-linecap="round">
    <path d="M334 214l-12 8"/><path d="M338 232l-12 2"/><path d="M332 250l-10-4"/>
  </g>
</svg>`,

    fearful: `
<svg viewBox="0 0 420 360" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M60 50Q210 12 360 50" stroke="#241B22" stroke-width="8" stroke-linecap="round"/>
  <circle cx="210" cy="30" r="9" fill="#FF9A6C" stroke="#241B22" stroke-width="4"/>
  <path d="M142 44L148 262" stroke="#241B22" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M278 44L272 262" stroke="#241B22" stroke-width="4.5" stroke-linecap="round"/>
  <g>
    <path d="M62 118c-5-11-21-8-21 5c0 13 21 25 21 25s21-12 21-25c0-13-16-16-21-5z" fill="#F15B4A" stroke="#241B22" stroke-width="5" stroke-linejoin="round" transform="rotate(-12 62 132)"/>
    <path d="M92 138q12 4 22 14" stroke="#241B22" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 10"/>
  </g>
  <g>
    <path d="M352 168c-22-2-42-16-44-36c18-8 40 0 48 22c10-20 32-26 48-16c0 22-20 32-40 34l-4 34c0 10-10 10-10 0z" fill="#F3C65A" stroke="#241B22" stroke-width="5" stroke-linejoin="round" transform="translate(-6 -10)"/>
    <path d="M326 150q-8 6-12 16" stroke="#241B22" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 10"/>
  </g>
  <g>
    <path d="M164 260c-4-34 2-64 20-76c12-8 44-8 56 0c18 12 24 42 20 76z" fill="#FFF8EC" stroke="#241B22" stroke-width="5" stroke-linejoin="round"/>
    <path d="M190 260l-6 30" stroke="#241B22" stroke-width="13" stroke-linecap="round"/><path d="M190 260l-6 30" stroke="#FFE7D2" stroke-width="7" stroke-linecap="round"/>
    <path d="M234 260l8 30" stroke="#241B22" stroke-width="13" stroke-linecap="round"/><path d="M234 260l8 30" stroke="#FFE7D2" stroke-width="7" stroke-linecap="round"/>
    <path d="M180 294h-14c-6 0-8 8-2 10h26" fill="#F15B4A" stroke="#241B22" stroke-width="4.2" stroke-linejoin="round"/>
    <path d="M242 296h14c6 0 8 8 2 10h-26" fill="#F15B4A" stroke="#241B22" stroke-width="4.2" stroke-linejoin="round"/>
    <circle cx="212" cy="148" r="36" fill="#FFE7D2" stroke="#241B22" stroke-width="5"/>
    <path d="M175 148c-2-28 15-46 38-46c24 0 40 18 37 47c-9-14-22-21-38-20c-16 0-28 7-37 19z" fill="#241B22"/>
    <circle cx="200" cy="150" r="3.8" fill="#241B22"/><circle cx="224" cy="150" r="3.8" fill="#241B22"/>
    <path d="M198 166q7-4 14 0q7 4 14 0" stroke="#241B22" stroke-width="3.6" stroke-linecap="round"/>
    <ellipse cx="190" cy="160" rx="6.5" ry="3.8" fill="#F15B4A" opacity=".6"/><ellipse cx="234" cy="160" rx="6.5" ry="3.8" fill="#F15B4A" opacity=".6"/>
    <path d="M172 208c-16 10-28 8-38-2" stroke="#241B22" stroke-width="13" stroke-linecap="round"/>
    <path d="M172 208c-16 10-28 8-38-2" stroke="#FFF8EC" stroke-width="7" stroke-linecap="round"/>
    <path d="M252 208c16 10 28 8 38-2" stroke="#241B22" stroke-width="13" stroke-linecap="round"/>
    <path d="M252 208c16 10 28 8 38-2" stroke="#FFF8EC" stroke-width="7" stroke-linecap="round"/>
  </g>
  <rect x="130" y="256" width="164" height="14" rx="7" fill="#241B22"/>
  <g stroke="#241B22" stroke-width="4" stroke-linecap="round" opacity=".55">
    <path d="M100 176q-12 32-2 64"/><path d="M86 190q-8 24-2 48"/>
    <path d="M320 176q12 32 2 64"/><path d="M334 190q8 24 2 48"/>
  </g>
  <path d="M10 310c40-22 80-22 120 0c40 22 90 22 130 0c42-22 90-22 150 4v38H10V310Z" fill="#6E4174" stroke="#241B22" stroke-width="5" stroke-linejoin="round"/>
  <path d="M46 330q16-10 32 0t32 0" stroke="#EEDCF0" stroke-width="4" stroke-linecap="round"/>
  <path d="M276 336q16-10 32 0t32 0" stroke="#EEDCF0" stroke-width="4" stroke-linecap="round"/>
  <g fill="#F3C65A" stroke="#241B22" stroke-width="3.5" stroke-linejoin="round">
    <path d="M94 78l3 8l8 3l-8 3l-3 8l-3-8l-8-3l8-3z"/>
    <path d="M318 92l3 8l8 3l-8 3l-3 8l-3-8l-8-3l8-3z"/>
  </g>
</svg>`,
  };

  /* 首页滚动的「关系小事」 */
  const MARQUEE_ITEMS = [
    '安全感不是不害怕，而是害怕时仍愿意开口',
    '好的关系，不是猜出来的，是说出来的',
    '你可以很爱一个人，也可以把自己照顾好',
    '边界不是墙，是让爱可以呼吸的门',
    '被看见，是亲密关系里最温柔的礼物',
  ];

  /* 体验留言（示例） */
  const TESTIMONIALS = [
    {
      quote: '原来我不是「作」，只是太怕被丢下。看到报告里那段话，突然有点想哭。',
      name: '小满',
      meta: '22 岁 · 焦虑型',
      theme: 'anxious',
    },
    {
      quote: '一直以为自己不需要任何人。其实我只是很怕开口之后，没有人接住。',
      name: '阿澈',
      meta: '27 岁 · 回避型',
      theme: 'avoidant',
    },
    {
      quote: '第一次知道，原来我可以既很爱一个人，也把自己照顾好。',
      name: '林一',
      meta: '29 岁 · 安全型',
      theme: 'secure',
    },
  ];

  /* ---------------------------------------------------------
     计分
     --------------------------------------------------------- */
  function levelOf(pct) {
    if (pct >= 80) return 'high';
    if (pct >= 50) return 'mid';
    return 'low';
  }

  function score(answers) {
    if (!Array.isArray(answers) || answers.length !== QUESTIONS.length) {
      throw new Error('答案数量不完整');
    }
    const dimRaw = {};
    DIMENSIONS.forEach((d) => { dimRaw[d.key] = 0; });
    let anxiety = 0;
    let avoidance = 0;

    QUESTIONS.forEach((q, i) => {
      const opt = q.options[answers[i]];
      if (!opt) throw new Error('存在无效选项');
      anxiety += opt.a;
      avoidance += opt.v;
      dimRaw[q.dim] += opt.f;
    });

    const anxietyPct = Math.round((anxiety / (QUESTIONS.length * 3)) * 100);
    const avoidancePct = Math.round((avoidance / (QUESTIONS.length * 3)) * 100);
    const anxietyHigh = anxiety >= (QUESTIONS.length * 3) / 2;
    const avoidanceHigh = avoidance >= (QUESTIONS.length * 3) / 2;

    let typeId = 'secure';
    if (anxietyHigh && avoidanceHigh) typeId = 'fearful';
    else if (anxietyHigh) typeId = 'anxious';
    else if (avoidanceHigh) typeId = 'avoidant';

    const dimList = DIMENSIONS.map((d) => {
      const raw = dimRaw[d.key];
      const max = QUESTIONS.filter((q) => q.dim === d.key).length * 3;
      const pct = Math.round((raw / max) * 100);
      const level = levelOf(pct);
      return {
        key: d.key,
        name: d.name,
        en: d.en,
        desc: d.desc,
        raw,
        max,
        pct,
        level,
        feedback: DIM_FEEDBACK[d.key][level],
      };
    });

    let topDim = dimList[0];
    let lowDim = dimList[0];
    dimList.forEach((d) => {
      if (d.pct > topDim.pct) topDim = d;
      if (d.pct < lowDim.pct) lowDim = d;
    });
    const balanced = topDim.pct === lowDim.pct;
    if (balanced) lowDim = null;

    const safetyIndex = Math.max(0, Math.min(100, 100 - Math.round((anxietyPct + avoidancePct) / 2)));

    return {
      answers: answers.slice(),
      anxietyRaw: anxiety,
      avoidanceRaw: avoidance,
      anxietyPct,
      avoidancePct,
      anxietyHigh,
      avoidanceHigh,
      typeId,
      type: TYPES[typeId],
      safetyIndex,
      dims: dimList.reduce((acc, d) => { acc[d.key] = d.pct; return acc; }, {}),
      dimList,
      topDim,
      lowDim,
      balanced,
      coordinate: { x: anxietyPct, y: avoidancePct },
    };
  }

  window.XINYU = {
    BRAND,
    DIMENSIONS,
    DIM_FEEDBACK,
    QUESTIONS,
    TYPES,
    TYPE_ORDER,
    ART,
    MARQUEE_ITEMS,
    TESTIMONIALS,
    score,
  };
})();
