import type {
  InterpretationDrift,
  InterpretationOutcome,
  MaturityStage,
  OracleSeed,
} from '../types.js';

export const DRIFT_CAP_BY_MATURITY: Record<MaturityStage, InterpretationDrift> = {
  萌芽: 'low',
  成长: 'mid',
  繁荣: 'high',
  神话: 'mythic',
};

export const DRIFT_WEIGHT_HINT_BY_MATURITY: Record<MaturityStage, string> = {
  萌芽:
    '误解应偏向建设性：协作、生产、礼俗形成；避免分裂、圣战、灭绝性冲突',
  成长:
    '可有断章取义，但后果以礼俗分歧、生产调整为主，冲突应可控',
  繁荣:
    '明显误读与派系冲突可发生，但须仍有因果逻辑，勿一步跳入终局',
  神话:
    '误解可凝结为神话/禁忌；仍须满足 mythic 间隔规则',
};

/** extension 目标占比（提示词与服务端参考） */
export const OUTCOME_EXTENSION_TARGET: Record<MaturityStage, number> = {
  萌芽: 0.7,
  成长: 0.5,
  繁荣: 0.3,
  神话: 0.2,
};

export const OUTCOME_HINT_BY_MATURITY: Record<MaturityStage, string> = {
  萌芽:
    '优先 interpretation_outcome=extension（≥70%）：神谕被正确领会并小步落实；misread 仅允许 low 且不得造成粮食/土地不可逆恶化',
  成长:
    'extension 与 misread 约各半（extension≥50%）；misread 上限 mid，以礼俗分歧、小摩擦为主',
  繁荣:
    'extension 约 30%，misread 可至 high，允许派系冲突',
  神话:
    'misread 可主导；extension 约 20%；仍须满足 mythic 间隔',
};

/** 萌芽/成长 misread 叙事中的负面生产关键词 */
export const NEGATIVE_PRODUCTION_KEYWORDS = [
  '收成反不如',
  '谷仓见底',
  '土地渐瘠',
  '无人收割',
  '收成凋敝',
  '土地板结',
  '谷仓空虚',
  '田间无人问津',
  '收成反比',
  '土地被榨干',
] as const;

const DRIFT_ORDER: InterpretationDrift[] = ['low', 'mid', 'high', 'mythic'];

const EARLY_STAGES: MaturityStage[] = ['萌芽', '成长'];

export function downgradeDriftToCap(
  drift: InterpretationDrift,
  cap: InterpretationDrift,
): InterpretationDrift {
  const driftIdx = DRIFT_ORDER.indexOf(drift);
  const capIdx = DRIFT_ORDER.indexOf(cap);
  return DRIFT_ORDER[Math.min(driftIdx, capIdx)]!;
}

export function isAntagonisticOracle(seed: OracleSeed | undefined): boolean {
  if (!seed) return false;
  return seed.intensity >= 0.7 || seed.cognitive_operation === 'suppress';
}

export function hasNegativeProductionNarrative(text: string): boolean {
  return NEGATIVE_PRODUCTION_KEYWORDS.some((kw) => text.includes(kw));
}

export function hasConsecutiveMisreads(
  recentOutcomes: InterpretationOutcome[] | undefined,
  threshold = 2,
): boolean {
  if (!recentOutcomes?.length) return false;
  const tail = recentOutcomes.slice(-threshold);
  return (
    tail.length >= threshold && tail.every((o) => o === 'misread')
  );
}

export interface NormalizeOutcomeInput {
  outcome: InterpretationOutcome;
  drift: InterpretationDrift;
  causalNarrative: string;
  maturityStage: MaturityStage;
  recentOutcomes?: InterpretationOutcome[];
  currentOracleSeed?: OracleSeed;
}

export interface NormalizeOutcomeResult {
  outcome: InterpretationOutcome;
  drift: InterpretationDrift;
  flipped: boolean;
  reason?: string;
}

export function normalizeOutcome(input: NormalizeOutcomeInput): NormalizeOutcomeResult {
  let { outcome, drift, causalNarrative, maturityStage } = input;
  let flipped = false;
  let reason: string | undefined;

  if (outcome === 'extension') {
    const capped = downgradeDriftToCap(drift, 'low');
    if (capped !== drift) {
      drift = capped;
      reason = 'extension 强制 drift=low';
    }
    return { outcome, drift, flipped, reason };
  }

  // misread path
  if (
    maturityStage === '萌芽' &&
    !isAntagonisticOracle(input.currentOracleSeed)
  ) {
    outcome = 'extension';
    drift = 'low';
    flipped = true;
    reason = '萌芽非对抗神谕默认翻转为 extension';
    return { outcome, drift, flipped, reason };
  }

  if (
    EARLY_STAGES.includes(maturityStage) &&
    hasConsecutiveMisreads(input.recentOutcomes, 2)
  ) {
    outcome = 'extension';
    drift = 'low';
    flipped = true;
    reason = '连续误解熔断翻转为 extension';
    return { outcome, drift, flipped, reason };
  }

  if (
    EARLY_STAGES.includes(maturityStage) &&
    hasNegativeProductionNarrative(causalNarrative)
  ) {
    outcome = 'extension';
    drift = 'low';
    flipped = true;
    reason = '负面生产叙事翻转为 extension';
    return { outcome, drift, flipped, reason };
  }

  return { outcome, drift, flipped, reason };
}

export function buildMaturityDriftBlock(stage: MaturityStage): string {
  const cap = DRIFT_CAP_BY_MATURITY[stage];
  return `【误解强度上限（世界成熟度：${stage}）】
本阶段 interpretation_drift 最高不得超过 ${cap}。
${DRIFT_WEIGHT_HINT_BY_MATURITY[stage]}`;
}

export function buildMaturityOutcomeBlock(stage: MaturityStage): string {
  const target = Math.round(OUTCOME_EXTENSION_TARGET[stage] * 100);
  return `【解读结果配比（世界成熟度：${stage}）】
本阶段 interpretation_outcome 优先 extension（目标≥${target}%）。
${OUTCOME_HINT_BY_MATURITY[stage]}`;
}
