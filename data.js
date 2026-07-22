/* =============================================================================
 * data.js  —  居家风水智能布局勘测助手 · 内置知识库
 * -----------------------------------------------------------------------------
 * 说明：
 *   1. 本文件集中存放所有"文案 + 规则 + 知识库"，方便后期修改与答辩讲解。
 *   2. 全部以纯 JS 全局变量导出（window.FS_DATA），不使用 ES Module，
 *      以保证 file:// 双击本地直接打开即可运行。
 *   3. 飞星排盘算法：年紫白飞星（洛书顺飞），见 app.js 的 computeFlyingStars()。
 * ========================================================================== */

(function (global) {
  'use strict';

  /* -------------------------------------------------------------------------
   * 一、九星（九宫飞星）基础知识库
   *   每颗星包含：编号、名称、别称、五行、吉凶等级、主事、开运/化解简述。
   *   吉凶等级 level：'daji'大吉 / 'ji'吉 / 'zhong'中性 / 'xiong'凶 / 'daxiong'大凶
   * ---------------------------------------------------------------------- */
  var STARS = {
    1: {
      num: 1, name: '一白', fullName: '一白贪狼星', element: '水',
      color: '#5b7fa6', level: 'ji', luck: '吉',
      title: '桃花 · 文昌 · 事业',
      desc: '一白水星，主人缘、桃花、文昌与事业升迁，为当元辅星之一。',
      good: '宜置流水摆件、鱼缸、蓝色系装饰，助旺人缘与事业。',
      cure: '若逢弱位，可用金属饰品（金生水）略作扶助。'
    },
    2: {
      num: 2, name: '二黑', fullName: '二黑巨门星', element: '土',
      color: '#8a8069', level: 'daxiong', luck: '大凶',
      title: '病符星 · 主疾病',
      desc: '二黑病符星，主疾病、肠胃、妇科与慢性病，为凶星之一。',
      good: '此方忌动土、忌久坐久卧，卧室/神台落此方需格外谨慎。',
      cure: '宜静不宜动，可挂铜铃、放金属摆件（金泄土气）化解，忌红黄火土之物。'
    },
    3: {
      num: 3, name: '三碧', fullName: '三碧禄存星', element: '木',
      color: '#5f8f5f', level: 'xiong', luck: '凶',
      title: '是非 · 口舌 · 官非',
      desc: '三碧蚩尤星，主口舌、是非、争执与官司诉讼。',
      good: '此方忌摆放尖锐、鲜绿植物过多，易招惹口舌。',
      cure: '宜用红色系（火泄木气）装饰或暖光化解，忌再添绿色木属之物。'
    },
    4: {
      num: 4, name: '四绿', fullName: '四绿文曲星', element: '木',
      color: '#6fa38a', level: 'ji', luck: '吉',
      title: '文昌 · 学业 · 桃花',
      desc: '四绿文昌星，主读书、考试、文书与桃花，利学子与文职。',
      good: '宜置文昌塔、书桌、绿植、山水挂画，助旺学业与创作。',
      cure: '若为已婚之家，桃花过旺可用白色化其木气以防烂桃花。'
    },
    5: {
      num: 5, name: '五黄', fullName: '五黄廉贞星', element: '土',
      color: '#b0603a', level: 'daxiong', luck: '大凶',
      title: '五黄煞 · 灾病之首',
      desc: '五黄廉贞星为九星第一凶煞，主重病、血光、意外与破败。',
      good: '此方最忌动土、装修、开门开窗、久留，切忌摆放火土红黄之物。',
      cure: '宜静，挂六帝钱、金属风铃（金泄土），流水/神台/床位皆应避开此方。'
    },
    6: {
      num: 6, name: '六白', fullName: '六白武曲星', element: '金',
      color: '#c9c2b6', level: 'ji', luck: '吉',
      title: '权威 · 偏财 · 驿马',
      desc: '六白武曲星，主权贵、偏财、驿马与贵人，利事业与官运。',
      good: '宜置金属摆件、铜制吉祥物，或供奉武财神以旺权威偏财。',
      cure: '弱位可用土属（土生金）之物略作扶助，如陶瓷、玉石。'
    },
    7: {
      num: 7, name: '七赤', fullName: '七赤破军星', element: '金',
      color: '#c0574f', level: 'xiong', luck: '凶',
      title: '破财 · 口舌 · 盗贼',
      desc: '七赤破军星，当元已退，主破财、口舌、盗贼与桃花劫。',
      good: '此方忌摆放过多尖锐金属，收银/财位落此方需防漏财。',
      cure: '宜用蓝黑色水属（水泄金气）之物化解，忌再添金属利器。'
    },
    8: {
      num: 8, name: '八白', fullName: '八白左辅星', element: '土',
      color: '#c9a15a', level: 'daji', luck: '大吉',
      title: '正财 · 当旺财星',
      desc: '八白左辅星为当元最旺财星（下元八运余气），主正财、置业与富贵。',
      good: '首选财位！宜置流水摆件、聚宝盆、招财吉祥物，明亮通透最佳。',
      cure: '此方喜动喜旺，忌堆放杂物、忌为厕所污秽之地。'
    },
    9: {
      num: 9, name: '九紫', fullName: '九紫右弼星', element: '火',
      color: '#c96a4f', level: 'ji', luck: '吉',
      title: '喜庆 · 桃花 · 未来财',
      desc: '九紫右弼星为下元九运当旺星，主喜庆、姻缘、名声与未来财。',
      good: '宜置红色系、暖光灯饰、喜庆挂画，助旺姻缘喜事与名气。',
      cure: '此方大旺，忌为厕所、杂乱阴暗，宜保持明亮洁净。'
    }
  };

  /* -------------------------------------------------------------------------
   * 二、方位定义
   *   顺序与九宫格布局对应（用于 UI 3x3 排盘）。
   *   grid：在 3x3 中的索引位置（0~8，左上到右下）。
   * ---------------------------------------------------------------------- */
  var DIRECTIONS = [
    { key: 'SE', name: '东南', grid: 0, deg: '112.5°~157.5°', wuxing: '木' },
    { key: 'S',  name: '正南', grid: 1, deg: '157.5°~202.5°', wuxing: '火' },
    { key: 'SW', name: '西南', grid: 2, deg: '202.5°~247.5°', wuxing: '土' },
    { key: 'E',  name: '正东', grid: 3, deg: '67.5°~112.5°',  wuxing: '木' },
    { key: 'C',  name: '中宫', grid: 4, deg: '全屋中心',       wuxing: '土' },
    { key: 'W',  name: '正西', grid: 5, deg: '247.5°~292.5°', wuxing: '金' },
    { key: 'NE', name: '东北', grid: 6, deg: '22.5°~67.5°',   wuxing: '土' },
    { key: 'N',  name: '正北', grid: 7, deg: '337.5°~22.5°',  wuxing: '水' },
    { key: 'NW', name: '西北', grid: 8, deg: '292.5°~337.5°', wuxing: '金' }
  ];

  /* 方位 key -> 中文名 快速映射 */
  var DIR_NAME = {};
  DIRECTIONS.forEach(function (d) { DIR_NAME[d.key] = d.name; });

  /* -------------------------------------------------------------------------
   * 三、年份 → 中宫飞星 对照（供 UI 下拉展示干支）
   *   算法在 app.js 动态计算，此处仅存干支/生肖等展示文案。
   * ---------------------------------------------------------------------- */
  var YEARS = [
    { year: 2026, ganzhi: '丙午年', zodiac: '马', center: 1, note: '一白入中，八白财星飞临西南' },
    { year: 2027, ganzhi: '丁未年', zodiac: '羊', center: 9, note: '九紫入中，喜庆桃花当旺' },
    { year: 2028, ganzhi: '戊申年', zodiac: '猴', center: 8, note: '八白财星入中宫，全屋财气聚中' },
    { year: 2029, ganzhi: '己酉年', zodiac: '鸡', center: 7, note: '七赤破军入中，防口舌破财' },
    { year: 2030, ganzhi: '庚戌年', zodiac: '狗', center: 6, note: '六白武曲入中，利权威偏财' },
    { year: 2031, ganzhi: '辛亥年', zodiac: '猪', center: 5, note: '五黄入中，全宅忌大动土' },
    { year: 2032, ganzhi: '壬子年', zodiac: '鼠', center: 4, note: '四绿文昌入中，利学业文书' },
    { year: 2033, ganzhi: '癸丑年', zodiac: '牛', center: 3, note: '三碧是非入中，慎防口舌' },
    { year: 2034, ganzhi: '甲寅年', zodiac: '虎', center: 2, note: '二黑病符入中，注重健康' },
    { year: 2035, ganzhi: '乙卯年', zodiac: '兔', center: 1, note: '一白入中，新一轮循环' }
  ];

  /* -------------------------------------------------------------------------
   * 四、可识别 / 可标记的物件类型
   *   预留给 AI 视觉识别（见 app.js 的 recognizeImageByAI 接口点位）。
   *   每类物件含：五行属性、喜忌方位倾向、专属评估规则关键词。
   * ---------------------------------------------------------------------- */
  var SPACES = [
    { key: 'entry', name: '玄关' }, { key: 'living', name: '客厅' },
    { key: 'dining', name: '餐厅' }, { key: 'master_bed', name: '主卧' },
    { key: 'second_bed', name: '次卧' }, { key: 'kids_room', name: '儿童房' },
    { key: 'study', name: '书房' }, { key: 'kitchen', name: '厨房' },
    { key: 'bathroom', name: '卫生间' }, { key: 'balcony', name: '阳台' },
    { key: 'shrine', name: '神台区' }, { key: 'hallway', name: '走廊' },
    { key: 'storage', name: '储物间' }, { key: 'other', name: '其他空间' }
  ];
  var SPACE_NAME = {};
  SPACES.forEach(function (space) { SPACE_NAME[space.key] = space.name; });

  var ITEM_CATEGORIES = [
    { key: 'furniture', name: '家具' },
    { key: 'appliance', name: '家电' },
    { key: 'kitchen_bath', name: '厨卫' },
    { key: 'structure', name: '门窗结构' },
    { key: 'decor_plant', name: '装饰绿植' },
    { key: 'fengshui', name: '风水供奉' }
  ];

  var COMMON_ITEM_KEYS = [
    'shafa', 'chuang', 'canzhuo', 'shuzhuo', 'yigui', 'door', 'window', 'jingzi',
    'dianshi', 'bingxiang', 'kongtiao', 'luzao', 'shuicao', 'weiyu', 'facaishu',
    'yugang', 'shentai', 'dengju'
  ];

  function item(key, name, icon, wuxing, category, like, dislike, spaces, avoidSpaces, aliases, tips) {
    return {
      key: key, name: name, icon: icon, wuxing: wuxing, category: category,
      like: like, dislike: dislike, spaces: spaces, avoidSpaces: avoidSpaces,
      aliases: aliases, tips: tips
    };
  }

  var ALL_ROOMS = SPACES.map(function (space) { return space.key; });
  var BED_ROOMS = ['master_bed', 'second_bed', 'kids_room'];
  var ITEMS = [
    /* 家具 10 */
    item('shafa', '沙发', '🛋️', '木', 'furniture', [], [], ['living', 'study', 'other'], [], ['长沙发', '单人沙发', '座椅'], '沙发宜背靠实墙、置于客厅旺方，忌背门背窗、横梁压顶及与入户动线直冲。'),
    item('chuang', '床位', '🛏️', '木', 'furniture', [], [], BED_ROOMS, ['kitchen', 'bathroom', 'shrine'], ['床', '双人床', '儿童床'], '床头须靠实墙，忌横梁压顶、房门直冲、镜照床、背靠窗，床下宜通风整洁。'),
    item('canzhuo', '餐桌', '🍽️', '木', 'furniture', [], [], ['dining', 'living', 'kitchen'], ['bathroom'], ['饭桌', '餐台'], '餐桌宜方正或圆润、餐区明亮，忌正对大门、厕所门及横梁压顶，避免被主要动线直冲。'),
    item('shuzhuo', '书桌', '🧑‍💻', '木', 'furniture', ['E', 'SE', 'N'], [], ['study', 'kids_room', 'master_bed', 'second_bed', 'living'], ['bathroom'], ['写字台', '学习桌', '办公桌'], '书桌宜置文昌位、背靠实墙且面门不背门，忌横梁压顶、正贴厕所墙或座后为空。'),
    item('chaji', '茶几', '🍵', '木', 'furniture', [], [], ['living', 'study', 'balcony'], [], ['咖啡桌', '边几'], '茶几宜低于沙发扶手、边角圆润并与沙发保持通行距离，忌过大阻塞客厅动线。'),
    item('yigui', '衣柜', '🗄️', '木', 'furniture', [], [], BED_ROOMS.concat(['storage']), [], ['衣橱', '更衣柜'], '衣柜宜靠墙填实、置于卧室暗侧，高柜忌压床头或紧逼房门，柜面镜忌正对床。'),
    item('shugui', '书柜', '📚', '木', 'furniture', ['E', 'SE'], [], ['study', 'living', 'kids_room'], [], ['书架', '藏书柜'], '书柜宜靠实墙、保持整齐稳固，忌高柜压迫座位或堵窗，开放格不宜堆放杂乱尖锐物。'),
    item('xiegui', '鞋柜', '👞', '木', 'furniture', [], [], ['entry', 'hallway', 'balcony'], ['shrine'], ['鞋架', '玄关鞋柜'], '鞋柜宜置玄关侧边、高不过肩并保持通风，忌敞口秽气冲门、过高阻挡纳气。'),
    item('chuangtougui', '床头柜', '🛌', '木', 'furniture', [], [], BED_ROOMS, [], ['床边柜', '床侧柜'], '床头柜宜成对或左右协调、低于床头，忌尖角冲床、堆放杂物或将强光电器贴近枕位。'),
    item('pingfeng', '屏风 / 玄关柜', '🪵', '木', 'furniture', [], [], ['entry', 'living', 'dining', 'hallway'], [], ['隔断', '玄关柜', '屏风'], '屏风与玄关柜可缓冲门路直冲，宜稳固通透、尺度适中，忌完全堵塞采光与主要通道。'),

    /* 家电 10 */
    item('dianshi', '电视 / 电视柜', '📺', '火', 'appliance', ['S', 'E', 'SE'], [], ['living', 'master_bed', 'second_bed', 'other'], [], ['电视机', '投影电视', '电视墙'], '电视属火性燥，宜置稳定电视墙并适度配绿植，卧室电视忌长期正对床，屏幕不用时宜遮暗。'),
    item('bingxiang', '冰箱', '🧊', '金', 'appliance', ['N', 'W', 'NW'], ['S'], ['kitchen', 'dining', 'living'], ['shrine'], ['雪柜', '冷藏柜'], '冰箱宜置厨房或餐区并保持充盈整洁，忌正对灶口、紧贴炉火或顶部长期堆压杂物。'),
    item('kongtiao', '空调', '🌬️', '金', 'appliance', [], [], ['living', 'dining', 'study'].concat(BED_ROOMS), [], ['冷气机', '空调挂机', '中央空调风口'], '空调出风忌直吹床头、沙发主位、书桌与餐桌坐处，宜侧吹或向上送风并定期清洁。'),
    item('xiyiji', '洗衣机', '🌀', '水', 'appliance', ['N', 'E'], ['S', 'C'], ['balcony', 'bathroom', 'kitchen'], ['shrine', 'master_bed', 'second_bed', 'kids_room'], ['洗衣设备', '滚筒洗衣机'], '洗衣机宜置阳台、卫生间或厨房角位并排水顺畅，忌居中宫、正对大门与神台。'),
    item('hongganji', '烘干机', '♨️', '火', 'appliance', ['S', 'E'], [], ['balcony', 'bathroom', 'storage'], BED_ROOMS, ['干衣机', '衣物烘干机'], '烘干机宜置通风干燥处并与水口保持安全距离，忌贴近床位、神台或堵塞通道。'),
    item('weibolu', '微波炉 / 烤箱', '♨️', '火', 'appliance', ['S', 'E', 'SE'], ['N'], ['kitchen', 'dining'], BED_ROOMS, ['微波炉', '电烤箱', '蒸烤箱'], '微波炉与烤箱宜置稳固操作台并远离水槽，忌正对冰箱、紧贴水口或置于头顶不稳高处。'),
    item('youyanji', '抽油烟机', '🌫️', '金', 'appliance', [], [], ['kitchen'], ALL_ROOMS.filter(function (k) { return k !== 'kitchen'; }), ['油烟机', '排烟机'], '抽油烟机宜与炉灶对中并保持清洁畅通，忌排烟受阻、油污积聚或风口倒灌。'),
    item('reshuiqi', '热水器', '🚿', '火', 'appliance', ['E', 'SE', 'S'], [], ['bathroom', 'kitchen', 'balcony'], BED_ROOMS.concat(['shrine']), ['燃气热水器', '电热水器'], '热水器宜通风、检修便利并符合安全规范，燃气设备忌安装在密闭卧室或紧邻神台。'),
    item('diannao', '电脑 / 工作台', '🖥️', '火', 'appliance', ['E', 'SE', 'N'], [], ['study', 'living', 'kids_room', 'master_bed', 'second_bed'], ['bathroom'], ['电脑桌', '显示器', '办公工位'], '电脑工作位宜背有实墙、侧面采光，忌背门、强光直射屏幕或线缆杂乱阻塞脚下。'),
    item('dengju', '灯具 / 主灯', '💡', '火', 'appliance', [], [], ALL_ROOMS, [], ['吊灯', '吸顶灯', '台灯', '射灯'], '客厅主灯宜明亮均衡，卧室光线宜柔和；灯具忌悬压床、沙发、餐桌或书桌正上方。'),

    /* 厨卫 8 */
    item('luzao', '炉灶 / 燃气灶', '🔥', '火', 'kitchen_bath', ['E', 'SE'], ['N'], ['kitchen'], ALL_ROOMS.filter(function (k) { return k !== 'kitchen'; }), ['灶台', '煤气灶', '电磁炉'], '炉灶忌正对大门、厕所门及水槽冰箱，灶后宜有靠，避免设在窗下或主要通道口。'),
    item('shuicao', '厨房水槽 / 水龙头', '🚰', '水', 'kitchen_bath', ['N', 'E'], [], ['kitchen'], [], ['洗菜盆', '厨房龙头', '水池'], '水槽忌与炉灶正对或紧邻，宜错位成 L 形或以操作台相隔，排水应畅通无漏。'),
    item('weiyu', '马桶 / 卫浴', '🚽', '水', 'kitchen_bath', [], ['C', 'S'], ['bathroom'], ALL_ROOMS.filter(function (k) { return k !== 'bathroom'; }), ['马桶', '坐便器', '厕所'], '马桶宜隐蔽、干燥洁净并常关盖，忌居中宫、正对卫生间门、大门或床位。'),
    item('xishoupen', '洗手盆', '🧼', '水', 'kitchen_bath', ['N', 'E'], [], ['bathroom', 'balcony'], [], ['洗脸盆', '浴室柜', '台盆'], '洗手盆宜保持干燥无漏水，镜柜与盆区忌正对卫生间门、床位或神台。'),
    item('linyu', '淋浴区', '🚿', '水', 'kitchen_bath', ['N', 'E'], [], ['bathroom'], ALL_ROOMS.filter(function (k) { return k !== 'bathroom'; }), ['淋浴房', '花洒', '冲凉房'], '淋浴区宜干湿分离、通风排水顺畅，忌积水、门口直冲床位或湿气外溢至居室。'),
    item('bathtub', '浴缸', '🛁', '水', 'kitchen_bath', ['N', 'E'], [], ['bathroom'], ALL_ROOMS.filter(function (k) { return k !== 'bathroom'; }), ['泡澡缸', '按摩浴缸'], '浴缸宜靠墙稳固、排水通畅并常保洁净，忌长期蓄浊水或正对卫生间入口。'),
    item('chuweitai', '厨房操作台 / 岛台', '🔪', '土', 'kitchen_bath', [], [], ['kitchen', 'dining'], [], ['橱柜台面', '中岛台', '料理台'], '操作台宜动线顺畅、边角圆润并保持整洁，忌阻断厨房入口或夹在炉灶与水槽之间过窄。'),
    item('lajitong', '垃圾桶', '🗑️', '土', 'kitchen_bath', [], [], ['kitchen', 'bathroom', 'balcony', 'storage'], ['entry', 'shrine'], ['废纸篓', '垃圾篓'], '垃圾桶宜加盖、及时清理并置于隐蔽通风处，忌正对大门、餐桌或紧邻神台。'),

    /* 门窗结构 8 */
    item('door', '大门', '🚪', '木', 'structure', [], [], ['entry'], [], ['入户门', '正门', '住宅大门'], '大门为主要纳气口，忌门对门、门对镜、直冲楼梯或长走廊，入口宜明亮整洁。'),
    item('room_door', '房门', '🚪', '木', 'structure', [], [], ALL_ROOMS, [], ['卧室门', '厨房门', '卫生间门', '室内门'], '房门宜开合顺畅，忌多门同线相冲、门后堆物或卫生间门长期正对床与餐区。'),
    item('window', '窗户', '🪟', '', 'structure', [], [], ALL_ROOMS, [], ['飘窗', '落地窗', '采光窗'], '窗户宜采光通风且完好，财位忌紧贴大窗导致气散，破损渗漏应及时修补。'),
    item('balcony', '阳台 / 露台', '🌤️', '木', 'structure', ['E', 'SE', 'S'], [], ['balcony', 'living', 'master_bed', 'second_bed'], [], ['生活阳台', '露台', '景观阳台'], '阳台宜明亮通畅、少堆杂物，忌排水堵塞、尖角外冲或大型柜体完全遮挡采光。'),
    item('stairs', '楼梯', '🪜', '木', 'structure', [], [], ['living', 'entry', 'hallway', 'other'], [], ['室内楼梯', '台阶', '旋转楼梯'], '楼梯口忌直冲大门、卧室门或神台，宜设置转折、屏风或柔和照明缓冲动线。'),
    item('beam', '横梁', '🏗️', '土', 'structure', [], [], ALL_ROOMS, [], ['房梁', '梁柱', '吊顶梁'], '横梁下忌长期安置床、沙发、餐桌、书桌或神台，可调整位置或以完整吊顶弱化压迫。'),
    item('column', '立柱', '🏛️', '土', 'structure', [], [], ALL_ROOMS, [], ['柱子', '承重柱', '墙柱'], '立柱尖角忌直冲床位、座位与大门，宜以柜体、圆角包覆或绿植柔化，但不得影响结构安全。'),
    item('corridor', '走廊 / 过道', '↔️', '木', 'structure', [], [], ['hallway', 'entry', 'living', 'other'], [], ['长廊', '通道', '过道'], '过道宜明亮通畅、避免杂物堆积，长走廊直冲大门或卧室门时宜用屏风与软装缓冲。'),

    /* 装饰绿植 8 */
    item('jingzi', '镜子', '🪞', '金', 'decor_plant', [], [], ALL_ROOMS, ['shrine'], ['穿衣镜', '全身镜', '镜柜'], '镜子忌正对大门、床、炉灶与神台，宜置侧墙或柜内，破损镜面应及时更换。'),
    item('shizhong', '时钟', '🕰️', '金', 'decor_plant', [], [], ['living', 'dining', 'study', 'hallway'], ['shrine'], ['挂钟', '座钟', '钟表'], '时钟宜数量适中并保持走时正常，忌正对大门、房门或悬于床头与座位正上方。'),
    item('shanshui', '山水字画', '🖼️', '水', 'decor_plant', ['N', 'E', 'SE'], [], ['living', 'study', 'entry'], BED_ROOMS, ['山水画', '风景画', '水墨画'], '山水画宜取背山面水、画中水势朝屋内，忌瀑布直泻座位或画面水流直冲大门。'),
    item('zhuangshihua', '其他装饰画', '🎨', '木', 'decor_plant', [], [], ['living', 'dining', 'study'].concat(BED_ROOMS), [], ['挂画', '壁画', '艺术画'], '装饰画题材宜明快和谐，客厅主墙与床头忌尖锐兵器、猛兽直扑或萧瑟枯败画面。'),
    item('huaping', '花瓶 / 插花', '💐', '木', 'decor_plant', ['SE', 'E', 'N'], [], ['living', 'dining', 'entry', 'study'].concat(BED_ROOMS), ['bathroom'], ['鲜花', '花瓶', '插花'], '鲜花宜常换清水并及时清理枯叶，已婚者卧室忌摆花过多，空花瓶宜收纳或插入常青枝。'),
    item('facaishu', '发财树 / 绿植', '🪴', '木', 'decor_plant', ['E', 'SE', 'S'], [], ['entry', 'living', 'dining', 'study', 'balcony'], ['bathroom'], ['盆栽', '发财树', '阔叶植物', '绿萝'], '阔叶常绿植物宜置玄关、客厅与文昌位，忌带刺植物占主位，枯黄植株应及时养护更换。'),
    item('yugang', '鱼缸 / 养鱼', '🐠', '水', 'decor_plant', ['N', 'SE', 'E'], ['S', 'C'], ['living', 'study', 'entry'], BED_ROOMS.concat(['kitchen', 'shrine']), ['水族箱', '鱼池', '生态缸'], '鱼缸宜置吉方并保持水清，忌在沙发背后、炉灶旁、卧室或神台同列，水体不宜过大。'),
    item('chuanglian', '窗帘 / 地毯', '🧵', '土', 'decor_plant', [], [], ALL_ROOMS, [], ['窗帘', '门帘', '地毯', '地垫'], '窗帘与地毯宜洁净完好、色调协调，忌长期遮暗采光、门垫破损或厚毯阻碍主要通道。'),

    /* 风水供奉 12 */
    item('caishen', '财神像', '🧧', '金', 'fengshui', ['SW', 'NW'], ['S'], ['shrine', 'living', 'entry', 'study'], BED_ROOMS.concat(['kitchen', 'bathroom']), ['文财神', '武财神', '关公财神'], '财神像宜背靠实墙；文财神面向屋内聚财，武财神面向门口，忌置卧室厨卫或横梁下。'),
    item('pixiu', '貔貅摆件', '🐲', '金', 'fengshui', ['NW', 'W', 'N'], [], ['living', 'entry', 'study'], BED_ROOMS.concat(['bathroom']), ['貔貅', '招财貔貅'], '貔貅头宜朝门窗外纳财，忌正对主人、床、镜与神台，摆定后不宜频繁挪动。'),
    item('liushui', '流水生财摆件', '⛲', '水', 'fengshui', ['N', 'SW', 'E', 'SE'], ['S', 'C'], ['living', 'entry', 'study'], BED_ROOMS.concat(['kitchen', 'shrine']), ['流水摆件', '风水轮', '流水喷泉'], '流水方向宜朝屋内，忌朝门窗外、置于卧室炉灶旁或凶方，水体须保持清洁流动。'),
    item('hulu', '铜葫芦', '🪬', '金', 'fengshui', ['NE', 'SW'], [], ALL_ROOMS, [], ['风水葫芦', '铜制葫芦'], '铜葫芦宜用于病符煞方或横梁附近化解，位置应稳固洁净，忌随意堆放或遮挡通道。'),
    item('shuijing', '水晶球 / 晶石', '🔮', '土', 'fengshui', ['SW', 'NE', 'C'], [], ['living', 'study', 'entry', 'shrine'], ['bathroom'], ['白水晶', '紫水晶', '水晶洞'], '水晶宜置文昌位、财位或清净明亮处，忌积尘、磕碰及部分晶石长期暴晒褪色。'),
    item('shentai', '神台 / 佛龛', '🛕', '', 'fengshui', ['NW', 'W', 'C', 'E'], ['S'], ['shrine', 'living', 'study'], BED_ROOMS.concat(['kitchen', 'bathroom']), ['佛龛', '神龛', '供桌'], '神台宜背靠实墙、清净向阳且高度适宜，忌靠近厨卫、置于卧室、横梁或楼梯下。'),
    item('jubaopen', '聚宝盆', '🏆', '土', 'fengshui', ['SW', 'W', 'NW'], [], ['living', 'entry', 'study', 'shrine'], ['bathroom'], ['招财盆', '聚财盆'], '聚宝盆宜置财位、柜内或稳固高处并保持整洁，忌空置破损、正对厕所或暴露于主要通道。'),
    item('jinchan', '金蟾', '🐸', '金', 'fengshui', ['W', 'NW', 'SW'], [], ['living', 'entry', 'study'], BED_ROOMS.concat(['bathroom']), ['三足金蟾', '招财蟾蜍'], '含钱金蟾宜头朝屋内，空口金蟾可朝门外，忌正对厕所、床位、神台或放置过低。'),
    item('wudiqian', '五帝钱', '🪙', '金', 'fengshui', ['W', 'NW'], [], ['entry', 'living', 'hallway', 'shrine'], [], ['六帝钱', '铜钱串', '五帝古钱'], '五帝钱宜悬于门槛、门后或煞位并固定整齐，忌来历不明、污损散乱或随意踩踏。'),
    item('wenchangta', '文昌塔', '🗼', '土', 'fengshui', ['E', 'SE', 'N'], [], ['study', 'kids_room', 'living'], ['bathroom', 'kitchen'], ['文昌笔', '学业塔'], '文昌塔宜置书房、书桌左前方或当年文昌位，忌放厕所厨房、落地受踩或蒙尘倾斜。'),
    item('shigandang', '泰山石敢当', '🪨', '土', 'fengshui', ['NE', 'SW'], [], ['entry', 'balcony', 'other'], BED_ROOMS.concat(['shrine']), ['石敢当', '泰山石'], '泰山石敢当宜用于室外路冲、墙角等明确形煞，须稳固朝向煞源，普通室内不宜随意摆放。'),
    item('qilin', '麒麟 / 龙龟', '🐉', '金', 'fengshui', ['E', 'NW', 'N'], [], ['living', 'entry', 'study', 'shrine'], BED_ROOMS.concat(['bathroom']), ['麒麟摆件', '龙龟', '瑞兽'], '麒麟或龙龟宜置客厅、玄关或办公位并朝向开阔处，忌正冲床位、厕所或与神像争位。')
  ];

  var ITEM_MAP = {};
  ITEMS.forEach(function (it) { ITEM_MAP[it.key] = it; });

  /* -------------------------------------------------------------------------
   * 六、通用禁忌清单（按空间/主题分类）
   * ---------------------------------------------------------------------- */
  var TABOOS = {
    bedroom: {
      title: '卧室（私密环境）禁忌',
      list: [
        '卧室忌供奉神像、佛像与祖先牌位，神灵宜清净、卧室阴私，供于卧室易生不安。',
        '床头忌正对房门（门冲），忌横梁压顶，忌背后无靠（空窗）。',
        '镜子忌正对床，易惊扰睡眠、招口舌是非。',
        '卧室忌摆放过多流水摆件与大鱼缸，水汽过重伤健康、招是非。',
        '猛兽、枯木、瀑布直泻类挂画忌挂于床头正上方。'
      ]
    },
    offering: {
      title: '供奉与供品建议',
      list: [
        '神台宜背靠实墙、清净向阳，忌背靠厕所、厨房、卧室与楼梯。',
        '神像高度宜过人头、神明高于祖先，忌置于横梁下、楼梯下。',
        '供品宜洁净新鲜，水果忌用梨（离）、忌成串葡萄（含"散"意，各地习俗不同酌情）。',
        '上香宜单数（1或3支），香炉忌满溢，神台忌积尘杂乱。',
        '荤素分开：观音、佛宜素供；关公、财神可荤供，忌混供混置。'
      ]
    },
    forbidden: {
      title: '禁止 / 慎重摆放物品',
      list: [
        '五黄、二黑凶方忌摆放流水、鱼缸、红色火属与动土装修。',
        '流水摆件水流忌朝向大门与窗外（财气外流），忌置于炉灶、卧室。',
        '山水挂画瀑布水流忌朝屋外、忌正对大门形成"水冲"。',
        '来历不明的旧物、古董、二手神像、干枯植物、破损镜子忌随意入宅。',
        '尖锐、猛兽、兵器、萧瑟枯败题材装饰忌置于客厅主墙与床头。'
      ]
    }
  };

  /* -------------------------------------------------------------------------
   * 七、界面文案 / About 参赛文案
   * ---------------------------------------------------------------------- */
  var TEXTS = {
    appName: '居家风水智能布局勘测助手',
    appSlogan: 'AI 多模态识别 × 流年九宫飞星知识库推理',
    about:
      '本项目解决普通住户不懂流年方位，随意摆放家具、电器、风水摆件与神台装饰，导致全屋布局相冲的痛点。' +
      '结合民俗传统规则，以 AI 多模态识别 + 知识库推理实现自动化居家布局勘测：' +
      '用户上传全屋各空间（客厅、卧室、厨房、卫浴、玄关、书房、阳台等）实拍照片并录入方位，' +
      '系统识别沙发、床位、餐桌、衣柜、电视、冰箱、炉灶、空调、洗衣机、灯具等家具电器，' +
      '以及财神像、貔貅、鱼缸、流水摆件、绿植、山水字画、镜子、门窗与神台等风水物件，' +
      '结合当年九宫飞星吉凶方位，输出结构化吉凶判定、冲突提示、针对性调整方案与完整民俗禁忌清单。' +
      '实用性强，赛道差异化明显，面向居家风水布局场景，可对接视觉识别 LLM 与文本生成 API。',
    disclaimer:
      '⚠️ 免责声明：本工具基于民俗传统文化与流年飞星知识库生成建议，仅供文化研究、' +
      '娱乐参考与布局灵感之用，不构成任何科学结论或决策依据，请理性看待传统民俗文化。'
  };

  /* -------------------------------------------------------------------------
   * 导出到全局
   * ---------------------------------------------------------------------- */
  global.FS_DATA = {
    STARS: STARS,
    DIRECTIONS: DIRECTIONS,
    DIR_NAME: DIR_NAME,
    YEARS: YEARS,
    SPACES: SPACES,
    SPACE_NAME: SPACE_NAME,
    ITEM_CATEGORIES: ITEM_CATEGORIES,
    COMMON_ITEM_KEYS: COMMON_ITEM_KEYS,
    ITEMS: ITEMS,
    ITEM_MAP: ITEM_MAP,
    TABOOS: TABOOS,
    TEXTS: TEXTS
  };

})(window);
