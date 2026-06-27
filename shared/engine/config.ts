import type {
  CognitiveOperation,
  OracleWeight,
  ValueAnchor,
} from '../types.js';

export const CAUSAL_CONTEXT_LIMIT = 10;

/** Minimum rounds between mythic interpretation_drift releases */
export const MYTHIC_MIN_ROUND_GAP = 4;

export const ORACLE_SLOT_CAPACITY = 4;

/** Positions 1–6 (newest-evicted first) in the oracle library */
export const ORACLE_LIBRARY_WEIGHT_TIER_1_END = 6;
export const ORACLE_LIBRARY_WEIGHT_TIER_1: OracleWeight = 0.5;
export const ORACLE_LIBRARY_WEIGHT_TIER_2: OracleWeight = 0.2;
export const ORACLE_SLOT_WEIGHT: OracleWeight = 1.0;

export const MATURITY_STAGE_THRESHOLDS = {
  萌芽: { min: 0, max: 25 },
  成长: { min: 26, max: 50 },
  繁荣: { min: 51, max: 75 },
  神话: { min: 76, max: 100 },
} as const;

export const INITIAL_WORLD_SNAPSHOT_TEXT = '荒原刚有人聚居，人们开始耕作';
export const WORLD_SNAPSHOT_SUMMARY_MAX = 150;
export const WORLD_SNAPSHOT_SUPPLEMENT_MAX = 80;
export const WORLD_SNAPSHOT_TEXT_MAX = 250;
export const INITIAL_WORLD_MATURITY_OVERALL = 5;

/** @deprecated v8.0 — drift pressure removed from main loop */
export const DIMENSION_DELTA_CONFIG = {
  base_step: 5,
  drift_modifiers: {
    low: { range: [0.0, 0.3] as const, multiplier: 1.0 },
    mid: { range: [0.3, 0.6] as const, multiplier: 2.0 },
    high: { range: [0.6, 0.9] as const, multiplier: 3.0 },
    mythic: { range: [0.9, 1.0] as const, multiplier: 4.0 },
  },
  max_extra_dimensions: 2,
  dimension_range: [0, 100] as const,
} as const;

/** @deprecated v8.0 — drift pressure removed from main loop */
export const DRIFT_PRESSURE_CONFIG = {
  low_threshold: 30,
  mid_threshold: 60,
  high_threshold: 85,
  per_cycle: {
    internal_contradiction_min: 10,
    internal_contradiction_max: 20,
    same_value_anchor_streak: 5,
    extreme_hidden_state: 15,
    extreme_dimension_high: 80,
    extreme_dimension_low: 20,
    high_intensity_input: 10,
    high_intensity_threshold: 0.8,
    silence_round: 5,
    natural_decay: -5,
    repeated_oracle_text_threshold: 3,
    repeated_oracle_text_bonus: 8,
  },
  initial_pressure: 0,
  pressure_range: [0, 100] as const,
} as const;

/** Natural opposing dimension pairs */
export const NATURAL_OPPOSING_PAIRS: ReadonlyArray<
  readonly [ValueAnchor, ValueAnchor]
> = [
  ['自由', '秩序'],
  ['集体主义', '自由'],
  ['传统性', '好奇心'],
  ['战争倾向', '生命价值'],
];

export const OPPOSING_OPERATIONS: ReadonlyArray<
  readonly [CognitiveOperation, CognitiveOperation]
> = [
  ['amplify', 'suppress'],
  ['sanctify', 'question'],
  ['amplify', 'question'],
  ['suppress', 'sanctify'],
];

export const VALUE_ANCHORS: readonly ValueAnchor[] = [
  '自由',
  '秩序',
  '信仰',
  '生命价值',
  '集体主义',
  '好奇心',
  '战争倾向',
  '传统性',
];

export const INITIAL_DIMENSION_MIN = 40;
export const INITIAL_DIMENSION_MAX = 60;

/** @deprecated v8.0 — nine-stage civilization model removed */
export const STAGE_LABELS = {
  seedling: '萌芽时代',
  自由: '流散时代',
  秩序: '律法时代',
  信仰: '神启时代',
  生命价值: '敬畏时代',
  集体主义: '共命时代',
  好奇心: '探索时代',
  战争倾向: '征服时代',
  传统性: '祖训时代',
} as const;

/** @deprecated v8.0 */
export type StageLabel = (typeof STAGE_LABELS)[keyof typeof STAGE_LABELS];

/** @deprecated v8.0 — fixed five perspectives in v8.0 */
export const STAGE_PERSPECTIVE_UNLOCKS: Record<StageLabel, readonly string[]> = {
  萌芽时代: ['农夫', '工匠', '游商'],
  神启时代: ['祭司', '信众'],
  律法时代: ['文书官', '士兵'],
  探索时代: ['航海者', '地图师'],
  征服时代: ['老兵', '边民'],
  共命时代: ['族长', '守墓人'],
  流散时代: ['流民', '独居者'],
  敬畏时代: ['医者', '送葬人'],
  祖训时代: ['说书人', '历法官'],
};

/** @deprecated v8.0 */
export const DIVINE_TITLES = [
  '静默者',
  '怀疑之神',
  '秩序之神',
  '遗忘之神',
  '生命之母',
  '战争之父',
  '真理探寻者',
  '苦难见证者',
  '自由之灵',
  '时间编织者',
] as const;

/** @deprecated v8.0 */
export type DivineTitleName = (typeof DIVINE_TITLES)[number];

/** v8.0 fixed villager perspectives */
export const FIXED_PERSPECTIVES = [
  '农夫',
  '工匠',
  '祭司',
  '商旅',
  '长者',
] as const;
