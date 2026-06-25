/** PRD §4.9.1 — 8 维度 × 6 短语 */

import type { ValueAnchor } from './types.js';

export const TRAIT_VOCAB: Record<ValueAnchor, readonly string[]> = {
  自由: ['个人自治', '松散同盟', '流散部落', '自由民传统', '抗拒集权', '迁徙本能'],
  秩序: ['律法崇拜', '等级森严', '文书治理', '统一度量', '集体纪律', '中央集权'],
  信仰: [
    '神明无处不在',
    '祭司权威',
    '神谕解读之争',
    '祭祀制度化',
    '末日预言传播',
    '圣物崇拜',
  ],
  生命价值: [
    '生命神圣化',
    '医疗禁忌',
    '牺牲被美化',
    '人口即是力量',
    '丧葬礼仪繁复',
    '反对死刑',
  ],
  集体主义: [
    '族群优先',
    '资源共享',
    '个体无名化',
    '家族即法律',
    '共责共罚',
    '集体记忆至上',
  ],
  好奇心: [
    '探索远洋',
    '自然哲学萌芽',
    '地图绘制狂热',
    '异族文化收集',
    '质疑成为风尚',
    '实验精神兴起',
  ],
  战争倾向: [
    '荣誉决斗流行',
    '全民皆兵',
    '征服叙事',
    '军事贵族崛起',
    '战利品经济',
    '边境摩擦常态化',
  ],
  传统性: [
    '祖先崇拜',
    '历法神圣不可改',
    '复古运动',
    '口传史诗制度化',
    '拒绝革新',
    '历史即律法',
  ],
} as const;

export const ALL_TRAIT_PHRASES: readonly string[] = Object.values(TRAIT_VOCAB).flat();

export function isValidTraitPhrase(phrase: string): boolean {
  return ALL_TRAIT_PHRASES.includes(phrase);
}

export function getDefaultTraitsForDimensions(
  dimensions: ValueAnchor[],
  count = 3,
): string[] {
  const result: string[] = [];
  for (const dim of dimensions) {
    const phrases = TRAIT_VOCAB[dim];
    if (phrases[0] && !result.includes(phrases[0])) {
      result.push(phrases[0]);
    }
    if (result.length >= count) break;
  }
  return result.slice(0, count);
}
