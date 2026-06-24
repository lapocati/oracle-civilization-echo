import type { FactorDefinition } from './types';

export const FACTORS: FactorDefinition[] = [
  {
    id: 'F1',
    requiredDimensions: ['order', 'survival'],
    effectType: 'targeted',
    targetDimension: 'survival',
    magnitude: 1,
    displayName: '铁幕稳定',
    logicSeed:
      '当危险减少而行为趋同，生命变得可预测——但可预测本身，也是一种无声的代价。',
  },
  {
    id: 'F2',
    requiredDimensions: ['order', 'happiness'],
    effectType: 'targeted',
    targetDimension: 'thought',
    magnitude: -2,
    displayName: '温柔驯化',
    logicSeed:
      '当不满消退而行为趋于一致，思考的冲动也随之溶解。人们并非被禁止怀疑——只是不再觉得有必要。',
  },
  {
    id: 'F3',
    requiredDimensions: ['order', 'thought'],
    effectType: 'targeted',
    targetDimension: 'thought',
    magnitude: -1,
    displayName: '理性枷锁',
    logicSeed:
      '当行为一致而解释多样，分歧被压缩进可接受的范围。思想仍在，但被修剪成统一的形状。',
  },
  {
    id: 'F4',
    requiredDimensions: ['survival', 'happiness'],
    effectType: 'targeted',
    targetDimension: 'thought',
    magnitude: -1,
    displayName: '饱食之困',
    logicSeed:
      '当危险远去而痛苦失声，追问的欲望也随之沉默。活得太安稳，便不再需要问为什么。',
  },
  {
    id: 'F5',
    requiredDimensions: ['survival', 'thought'],
    effectType: 'targeted',
    targetDimension: 'order',
    magnitude: -1,
    displayName: '求真裂隙',
    logicSeed:
      '当认知分歧增长而生存压力仍在，人们开始追问资源分配的正当性。统一的行动开始出现裂缝。',
  },
  {
    id: 'F6',
    requiredDimensions: ['happiness', 'thought'],
    effectType: 'targeted',
    targetDimension: 'survival',
    magnitude: -1,
    displayName: '虚无的安宁',
    logicSeed:
      '当痛苦失声而解释激增，意义本身变得不再可靠。人们不再为存续而挣扎，因为「存续」这个词已无人能定义。',
  },
  {
    id: 'F7',
    requiredDimensions: ['order', 'survival', 'happiness'],
    effectType: 'targeted',
    targetDimension: 'thought',
    magnitude: -2,
    displayName: '黄金囚笼',
    logicSeed:
      '当危险、冲突与不满同步消退，变化本身被暂停。镀金的静止里，无人再想起还有「外面」。',
  },
  {
    id: 'F8',
    requiredDimensions: ['order', 'survival', 'thought'],
    effectType: 'targeted',
    targetDimension: 'survival',
    magnitude: 2,
    displayName: '清醒的镣铐',
    logicSeed:
      '当规则、安全与认知同时在线，文明学会了精确地活下去——但这种精确，容不下意外。',
  },
  {
    id: 'F9',
    requiredDimensions: ['order', 'happiness', 'thought'],
    effectType: 'targeted',
    targetDimension: 'happiness',
    magnitude: 2,
    displayName: '温和的真相',
    logicSeed:
      '当思考被允许，但只以不刺痛任何人的方式表达，幸福变得轻盈而脆弱——像一层薄冰上的暖阳。',
  },
  {
    id: 'F10',
    requiredDimensions: ['survival', 'happiness', 'thought'],
    effectType: 'targeted',
    targetDimension: 'thought',
    magnitude: 2,
    displayName: '短暂觉醒',
    logicSeed:
      '当安全、满足与认知同时出现，追问变成一种短暂的集体冲动——但它能持续多久，无人知晓。',
  },
  {
    id: 'F11',
    requiredDimensions: ['order', 'survival', 'happiness', 'thought'],
    effectType: 'regressToMean',
    regressionAmount: 1,
    displayName: '神的稀释',
    logicSeed:
      '当文明同时拥有规则、安全、满足与怀疑，它开始不需要神。神被理解，也被稀释——一切都还在，但不再有绝对的中心。',
  },
];

export const FACTOR_MAP = Object.fromEntries(
  FACTORS.map((factor) => [factor.id, factor]),
) as Record<string, FactorDefinition>;
