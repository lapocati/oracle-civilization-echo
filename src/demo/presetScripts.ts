import type { CharacterRole, CivilizationStage } from '../game/types';

export const ROLE_LABELS: Record<CharacterRole, string> = {
  farmer: '农夫',
  scholar: '学者',
  warrior: '战士',
  priest: '祭司',
  ruler: '执政者',
  merchant: '商人',
};

export const ROLE_BORDER_COLORS: Record<CharacterRole, string> = {
  farmer: '#B8860B',
  scholar: '#4A6FA5',
  warrior: '#8B4513',
  priest: '#E8E4D9',
  ruler: '#4A4A4A',
  merchant: '#C8A96B',
};

export interface StatusPanelMock {
  era: string;
  temperament: string[];
  title: string;
  tendencies: { name: string; bar: string }[];
  eventChain: string[];
}

export interface CycleScript {
  cycleIndex: number;
  events: [string, string];
  candidateCardIds: string[];
  villagers: { role: CharacterRole; line: string }[];
  oracleOpening: string;
  oracleAfterReveal: string;
  chronicle: string;
  statusSnapshot: StatusPanelMock;
}

export const CYCLE_COUNT = 5;

const TENDENCY_TEMPLATE: StatusPanelMock['tendencies'] = [
  { name: '自由', bar: '██████░░░░' },
  { name: '秩序', bar: '█████░░░░░' },
  { name: '信仰', bar: '███░░░░░░░' },
  { name: '生命价值', bar: '████░░░░░░' },
  { name: '集体主义', bar: '██████░░░░' },
  { name: '好奇心', bar: '██░░░░░░░░' },
  { name: '战争倾向', bar: '███░░░░░░░' },
  { name: '传统性', bar: '█████░░░░░' },
];

export const CYCLE_SCRIPTS: CycleScript[] = [
  {
    cycleIndex: 0,
    events: [
      '祭坛上的灰烬尚未冷却，村落仍在等待第一场雨。',
      '农夫与祭司对「洁净」一词产生了不同的理解。',
    ],
    candidateCardIds: ['H1', 'S2', 'O2'],
    villagers: [
      { role: 'farmer', line: '雨水比去年少了。神明，我们该向谁求？' },
      { role: 'priest', line: '灰烬落在祭坛上。这是洁，还是污？' },
    ],
    oracleOpening:
      '他们在诉说现象，尚未指向答案。见证者，请降下第一条神谕，为他们确认一种正在发生的趋势。',
    oracleAfterReveal:
      '我会将你的意志传达给他们。他们听见了——只是尚未明白你的本意。',
    chronicle: '第一纪元，不满消退，村落里第一次听见轻快的脚步声。',
    statusSnapshot: {
      era: '村庄时代',
      temperament: ['谨慎', '口耳相传', '敬畏自然'],
      title: '初临者',
      tendencies: TENDENCY_TEMPLATE,
      eventChain: [
        '祭坛灰烬引发洁净之争',
        '村落进入第一个神谕周期',
      ],
    },
  },
  {
    cycleIndex: 1,
    events: [
      '边境哨所报告火光已熄，商路重新开放。',
      '学者开始在公共场合质疑神迹的真实性。',
    ],
    candidateCardIds: ['H3', 'S2', 'I1'],
    villagers: [
      { role: 'scholar', line: '若无人见过你，我们怎知所信非虚？' },
      { role: 'warrior', line: '边境的火光近了。神明，是战是退？' },
      { role: 'merchant', line: '邻邦愿用粮换盐。这是机会，还是陷阱？' },
    ],
    oracleOpening:
      '生存与幸福的张力正在加大。他们需要你的下一条神谕来确认方向。',
    oracleAfterReveal:
      '边界安静下来，生存变得可预测——代价尚未显现。',
    chronicle: '第二纪元，边界安静下来，聚落开始相信明天仍会到来。',
    statusSnapshot: {
      era: '聚落时代',
      temperament: ['怀疑萌芽', '贸易复苏', '边境警觉'],
      title: '守望者',
      tendencies: TENDENCY_TEMPLATE.map((t, i) =>
        i === 1 ? { ...t, bar: '██████░░░░' } : t,
      ),
      eventChain: [
        '边境火光熄灭',
        '学者公开质疑神迹',
        '商路重新开放',
      ],
    },
  },
  {
    cycleIndex: 2,
    events: [
      '广场上的争吵日渐稀少，人们开始用同一套礼节问候。',
      '土地仍记得每一粒种子的名字，人却渐渐忘了。',
    ],
    candidateCardIds: ['H2', 'S3', 'O1'],
    villagers: [
      { role: 'ruler', line: '继承人尚幼。神明，谁该执掌权柄？' },
      { role: 'farmer', line: '土地记得每一粒种子的名字，人却渐渐忘了。' },
    ],
    oracleOpening:
      '秩序正在渗入日常。三种倾向已在你槛位中并存，请继续引导。',
    oracleAfterReveal:
      '举止趋于一致，追问的声音变轻了。他们记住了你的话。',
    chronicle: '第三纪元，举止趋于一致，小镇的广场不再争吵。',
    statusSnapshot: {
      era: '小镇时代',
      temperament: ['礼仪统一', '追问式微', '权力真空'],
      title: '秩序之神',
      tendencies: TENDENCY_TEMPLATE.map((t, i) =>
        i === 1 ? { ...t, bar: '███████░░░' } : t,
      ),
      eventChain: [
        '广场争吵减少',
        '继承权争论持续',
        '礼节趋于统一',
      ],
    },
  },
  {
    cycleIndex: 3,
    events: [
      '同一本书，有人读到祝福，有人读到诅咒。',
      '仪式仍在，但信众开始私下交换别的说法。',
    ],
    candidateCardIds: ['H2', 'S3', 'I2'],
    villagers: [
      { role: 'scholar', line: '同一本书，有人读到祝福，有人读到诅咒。' },
      { role: 'priest', line: '仪式仍在，但信众开始私下交换别的说法。' },
    ],
    oracleOpening:
      '四道神谕已齐。下一步将决定文明如何理解你——请降下神谕。',
    oracleAfterReveal:
      '一切仍在，但中心正在变淡。他们开始用多种方式解释你的意志。',
    chronicle: '第四纪元，分歧与统一并存，城邦开始质疑绝对中心。',
    statusSnapshot: {
      era: '城邦时代',
      temperament: ['解释多元', '仪式空心化', '思想活跃'],
      title: '怀疑之神',
      tendencies: TENDENCY_TEMPLATE.map((t, i) =>
        i === 5 ? { ...t, bar: '████░░░░░░' } : t,
      ),
      eventChain: [
        '经典多重解读出现',
        '信众私下交换说法',
        '城邦质疑绝对中心',
      ],
    },
  },
  {
    cycleIndex: 4,
    events: [
      '人们不再谈论痛苦，但刀仍握在手里。',
      '统治者询问：若神谕已满，该遗忘哪一条？',
    ],
    candidateCardIds: ['H3', 'S2', 'I3'],
    villagers: [
      { role: 'warrior', line: '他们不再谈论痛苦，但刀仍握在手里。' },
      { role: 'merchant', line: '人们交换微笑，却不再交换真相。' },
      { role: 'ruler', line: '神明，若神谕已满，该遗忘哪一条？' },
    ],
    oracleOpening:
      '槛位将满。新的确认需要旧的让位——请降下神谕。',
    oracleAfterReveal:
      '第五代人已经忘记了你的原意。痛苦失声，幸福变得轻盈而脆弱。',
    chronicle: '第五纪元，一道神谕被忘却，另一道取而代之，王国继续向前。',
    statusSnapshot: {
      era: '王国时代',
      temperament: ['痛苦失声', '表面和谐', '遗忘蔓延'],
      title: '遗忘之神',
      tendencies: TENDENCY_TEMPLATE.map((t, i) =>
        i === 3 ? { ...t, bar: '███████░░░' } : t,
      ),
      eventChain: [
        '痛苦话题消失',
        '微笑取代真相交换',
        '最早的神谕被新谕顶替',
      ],
    },
  },
];

export const SILENCE_ORACLE_LINE =
  '你选择了沉默。文明仍在，只是听不见你的确认。';

export const SILENCE_PLAYER_LABEL = '保持沉默';

/** @deprecated legacy turn scripts — use CYCLE_SCRIPTS */
export interface TurnScript {
  turn: number;
  candidateCardIds: string[];
  villagers: { role: CharacterRole; line: string }[];
  oracleAnalysis: string;
  oracleExplain: { explicit: string; silent: string };
  chronicle: string;
}

export const STAGE_BY_TURN: Record<number, CivilizationStage> = {
  1: 'village',
  2: 'village',
  3: 'settlement',
  4: 'town',
  5: 'cityState',
};

export const STAGE_LABELS: Record<CivilizationStage, string> = {
  village: '村庄时代',
  settlement: '聚落时代',
  town: '小镇时代',
  cityState: '城邦时代',
  kingdom: '王国时代',
  empire: '帝国时代',
  goldenAge: '黄金时代',
  ruins: '废墟时代',
};

export function getCycleScript(cycleIndex: number): CycleScript {
  const normalized = ((cycleIndex % CYCLE_COUNT) + CYCLE_COUNT) % CYCLE_COUNT;
  const script = CYCLE_SCRIPTS.find((entry) => entry.cycleIndex === normalized);
  if (!script) {
    throw new Error(`No script for cycle ${cycleIndex}`);
  }
  return script;
}

/** @deprecated use getCycleScript */
export function getTurnScript(turn: number): TurnScript {
  const script = getCycleScript(turn - 1);
  return {
    turn,
    candidateCardIds: script.candidateCardIds,
    villagers: script.villagers,
    oracleAnalysis: script.oracleOpening,
    oracleExplain: {
      explicit: script.oracleAfterReveal,
      silent: script.oracleAfterReveal,
    },
    chronicle: script.chronicle,
  };
}
