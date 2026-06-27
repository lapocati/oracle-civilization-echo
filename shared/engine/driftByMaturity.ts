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
  萌芽: 0.35,
  成长: 0.45,
  繁荣: 0.25,
  神话: 0.15,
};

export const OUTCOME_HINT_BY_MATURITY: Record<MaturityStage, string> = {
  萌芽:
    'misread 目标约 65%（正向误解为主）：听岔/曲解却歪打正着，促成礼俗、协作、小生产改善；drift 仅 low；extension 约 35%',
  成长:
    'misread 目标约 55%：以礼俗分歧、小摩擦为主，负面生产恶化须避免；extension 约 45%；misread 上限 mid',
  繁荣:
    'misread 目标约 75%，须有派系摩擦、仪式僵化或资源波折等可感知代价；extension 约 25%；misread 可至 high',
  神话:
    'misread 主导（约 85%）；extension 约 15%；high/mythic 须写神话凝结或禁忌；仍须满足 mythic 间隔',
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

const LATE_STAGES: MaturityStage[] = ['繁荣', '神话'];

export function downgradeDriftToCap(
  drift: InterpretationDrift,
  cap: InterpretationDrift,
): InterpretationDrift {
  const driftIdx = DRIFT_ORDER.indexOf(drift);
  const capIdx = DRIFT_ORDER.indexOf(cap);
  return DRIFT_ORDER[Math.min(driftIdx, capIdx)]!;
}

export function upgradeDriftToFloor(
  drift: InterpretationDrift,
  floor: InterpretationDrift,
): InterpretationDrift {
  const driftIdx = DRIFT_ORDER.indexOf(drift);
  const floorIdx = DRIFT_ORDER.indexOf(floor);
  return DRIFT_ORDER[Math.max(driftIdx, floorIdx)]!;
}

/** overall > 50 时 misread 的 drift 下限 */
export function computeDriftFloor(overall: number): InterpretationDrift | null {
  if (overall <= 50) return null;
  if (overall <= 60) return 'low';
  if (overall <= 70) return 'mid';
  return 'high';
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

export function allExtensions(
  outcomes: InterpretationOutcome[],
  minCount: number,
): boolean {
  if (outcomes.length < minCount) return false;
  const tail = outcomes.slice(-minCount);
  return tail.every((o) => o === 'extension');
}

export interface NormalizeOutcomeInput {
  outcome: InterpretationOutcome;
  drift: InterpretationDrift;
  causalNarrative: string;
  maturityStage: MaturityStage;
  maturityOverall?: number;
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

  // misread path — 萌芽/成长：仅拦截负面误解，保留正向误解
  if (
    EARLY_STAGES.includes(maturityStage) &&
    hasConsecutiveMisreads(input.recentOutcomes, 2) &&
    hasNegativeProductionNarrative(causalNarrative)
  ) {
    outcome = 'extension';
    drift = 'low';
    flipped = true;
    reason = '连续负面误解熔断翻转为 extension';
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

  if (EARLY_STAGES.includes(maturityStage)) {
    const capped = downgradeDriftToCap(drift, 'low');
    if (capped !== drift) {
      drift = capped;
      reason = '萌芽/成长正向误解 drift 上限 low';
    }
  }

  const floor =
    input.maturityOverall != null
      ? computeDriftFloor(input.maturityOverall)
      : null;
  if (floor) {
    const raised = upgradeDriftToFloor(drift, floor);
    if (raised !== drift) {
      drift = raised;
      reason = reason
        ? `${reason}; overall>${input.maturityOverall} drift 下限 ${floor}`
        : `overall>${input.maturityOverall} misread drift 下限 ${floor}`;
    }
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
  const extTarget = Math.round(OUTCOME_EXTENSION_TARGET[stage] * 100);
  const misreadTarget = 100 - extTarget;
  return `【解读结果配比（世界成熟度：${stage}）】
本阶段 misread 目标约 ${misreadTarget}%，extension 约 ${extTarget}%。
${OUTCOME_HINT_BY_MATURITY[stage]}`;
}

export interface OutcomeQuotaInput {
  maturityStage: MaturityStage;
  maturityOverall: number;
  recentOutcomes: InterpretationOutcome[];
  recentCausalTexts?: string[];
  currentOutcome: InterpretationOutcome;
  currentCausalNarrative: string;
}

/** 配比失衡时返回 retry 提示，否则 null */
export function buildOutcomeRetryHint(input: OutcomeQuotaInput): string | null {
  const {
    maturityStage,
    maturityOverall,
    recentOutcomes,
    recentCausalTexts,
    currentOutcome,
    currentCausalNarrative,
  } = input;

  if (
    EARLY_STAGES.includes(maturityStage) &&
    allExtensions(recentOutcomes, 3) &&
    currentOutcome === 'extension'
  ) {
    return (
      '【配比纠偏】近期连续多轮均为 extension。本轮必须产出 misread：' +
      '写正向误解（听岔/曲解却歪打正着），interpretation_outcome=misread，interpretation_drift=low。'
    );
  }

  if (
    LATE_STAGES.includes(maturityStage) &&
    recentOutcomes.length >= 3
  ) {
    const tail = recentOutcomes.slice(-4);
    const extensionCount = tail.filter((o) => o === 'extension').length;
    if (extensionCount >= 3 && currentOutcome === 'extension') {
      const floor = computeDriftFloor(maturityOverall) ?? 'mid';
      return (
        `【配比纠偏】近期 extension 过多。本轮必须产出 misread，` +
        `interpretation_drift 不低于 ${floor}，须写可感知代价（派系、仪式僵化或资源波折）。`
      );
    }
  }

  const recentMisreadTexts = (recentCausalTexts ?? []).slice(-3);
  const allRecentMisread =
    recentOutcomes.length >= 3 &&
    recentOutcomes.slice(-3).every((o) => o === 'misread');
  const allRecentNegative =
    allRecentMisread &&
    recentMisreadTexts.length >= 3 &&
    recentMisreadTexts.every(hasNegativeProductionNarrative);

  if (
    allRecentNegative &&
    currentOutcome === 'misread' &&
    hasNegativeProductionNarrative(currentCausalNarrative)
  ) {
    return (
      '【反螺旋纠偏】近期连续负面误解且生产恶化。本轮优先 extension 或正向 misread（歪打正着），' +
      '勿再加深粮食/土地灾难。'
    );
  }

  return null;
}
