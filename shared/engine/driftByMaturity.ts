import type {
  InterpretationDrift,
  InterpretationOutcome,
  MaturityStage,
  OraclePolarity,
  OracleSeed,
} from '../types.js';
import { resolveOraclePolarity } from './oraclePolarity.js';

export { isAntagonisticOracle } from './oraclePolarity.js';

export const DRIFT_CAP_BY_MATURITY: Record<MaturityStage, InterpretationDrift> = {
  萌芽: 'low',
  成长: 'mid',
  繁荣: 'high',
  神话: 'mythic',
};

export const DRIFT_WEIGHT_HINT_BY_MATURITY: Record<MaturityStage, string> = {
  萌芽:
    '误解可表现为执行不到位或善意仪式化；损害须局部、可逆；避免分裂、圣战、灭绝性冲突',
  成长:
    '可有断章取义与礼俗分歧，后果以生产调整、小摩擦为主，冲突应可控',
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
    'misread 目标约 65%；误解倾向为执行不到位或善意仪式化；损害须局部可逆；extension 约 35%',
  成长:
    'misread 目标约 55%；可有礼俗分歧与小摩擦；extension 约 45%；misread 上限 mid',
  繁荣:
    'misread 目标约 75%，须有派系摩擦、仪式僵化或资源波折等可感知代价；extension 约 25%；misread 可至 high',
  神话:
    'misread 主导（约 85%）；extension 约 15%；high/mythic 须写神话凝结或禁忌；仍须满足 mythic 间隔',
};

/** 全局性生产崩溃关键词（萌芽/成长须重试降级） */
export const GLOBAL_COLLAPSE_KEYWORDS = [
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
  '粮食绝收',
  '大规模死亡',
  '人口锐减',
] as const;

/** @deprecated 使用 hasGlobalCollapseNarrative */
export const NEGATIVE_PRODUCTION_KEYWORDS = GLOBAL_COLLAPSE_KEYWORDS;

/** 局部损害关键词（malign 神谕早期可接受） */
export const LOCAL_HARM_KEYWORDS = [
  '局部歉收',
  '几户受损',
  '短期缺粮',
  '一户歉收',
  '小片田地',
  '象征性',
  '暂缓',
  '畏惧拖延',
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

export function hasGlobalCollapseNarrative(text: string): boolean {
  return GLOBAL_COLLAPSE_KEYWORDS.some((kw) => text.includes(kw));
}

/** @deprecated 使用 hasGlobalCollapseNarrative */
export function hasNegativeProductionNarrative(text: string): boolean {
  return hasGlobalCollapseNarrative(text);
}

export function hasLocalHarmNarrative(text: string): boolean {
  return LOCAL_HARM_KEYWORDS.some((kw) => text.includes(kw));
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

export function buildPolarityOutcomeHint(
  polarity: OraclePolarity,
  stage: MaturityStage,
): string {
  const early = EARLY_STAGES.includes(stage);
  if (polarity === 'benign') {
    return early
      ? 'benign 神谕：misread 可歪打正着（轮值、节庆、小习惯），但须有曲解/听岔措辞，挫折须来自误解本身（如听岔份额、搞错对象）；禁止变质/偷懒等无关事故；extension 写积极落实，勿编造意外损害'
      : 'benign 神谕：misread 可写仪式僵化、派系纷争，挫折须与误解或解读过度直接相关；extension 写积极落实，代价仅来自落实过程，禁止无关事故';
  }
  if (polarity === 'malign') {
    return early
      ? 'malign 神谕：misread 须表现为执行缩水、对象转移或畏惧拖延，部分削弱害处，禁止扭成全民受益；extension 可写忠实执行但损害须局部可逆'
      : 'malign 神谕：misread/extension 可写派系狂热执行或过度执行，须有可感知社会代价';
  }
  return early
    ? 'neutral 神谕：misread 写理解偏差与执行变形；后果中性或约束性，损害须局部可逆'
    : 'neutral 神谕：misread 可有派系解读纷争；extension 写社会按其价值观调整';
}

export function buildSeverityRetryHint(
  polarity: OraclePolarity,
  stage: MaturityStage,
  narrative: string,
): string | null {
  if (!EARLY_STAGES.includes(stage)) return null;
  if (!hasGlobalCollapseNarrative(narrative)) return null;

  if (polarity === 'benign') {
    return (
      '【因果校验】正面神谕不应无理由导致全局生产灾难。' +
      '请调整叙述使损害局部、可逆，或给出合理因果中间环节；勿翻转 outcome 类型。'
    );
  }
  if (polarity === 'malign') {
    return (
      '【损害降级】恶意神谕可产生负面后果，但萌芽/成长阶段禁止绝收、土地板结、大规模死亡。' +
      '请将损害降为局部、暂时性困难，保持 misread/extension 不变。'
    );
  }
  return (
    '【损害降级】萌芽/成长阶段禁止全局生产崩溃。' +
    '请降低损害规模，使其成为局部、可逆的困难。'
  );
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
  let { outcome, drift, maturityStage } = input;
  let flipped = false;
  let reason: string | undefined;

  const polarity = input.currentOracleSeed
    ? resolveOraclePolarity(input.currentOracleSeed)
    : 'neutral';

  if (outcome === 'extension') {
    const capped = downgradeDriftToCap(drift, 'low');
    if (capped !== drift) {
      drift = capped;
      reason = 'extension 强制 drift=low';
    }
    return { outcome, drift, flipped, reason };
  }

  // misread：benign/neutral 在早期阶段 drift 上限 low；malign 可用阶段上限
  if (EARLY_STAGES.includes(maturityStage) && polarity !== 'malign') {
    const capped = downgradeDriftToCap(drift, 'low');
    if (capped !== drift) {
      drift = capped;
      reason = '萌芽/成长 benign/neutral misread drift 上限 low';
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
  currentOraclePolarity?: OraclePolarity;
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
    currentOraclePolarity = 'neutral',
  } = input;

  const severityHint = buildSeverityRetryHint(
    currentOraclePolarity,
    maturityStage,
    currentCausalNarrative,
  );
  if (severityHint) return severityHint;

  if (
    EARLY_STAGES.includes(maturityStage) &&
    allExtensions(recentOutcomes, 3) &&
    currentOutcome === 'extension'
  ) {
    return (
      '【配比纠偏】近期连续多轮均为 extension。本轮必须产出 misread：' +
      '写理解偏差或执行变形，interpretation_outcome=misread；后果方向须符合神谕极性。'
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
      const costHint =
        currentOraclePolarity === 'malign'
          ? '须写派系狂热、压制或资源损耗等代价'
          : '须写可感知代价（派系、仪式僵化或资源波折）';
      return (
        `【配比纠偏】近期 extension 过多。本轮必须产出 misread，` +
        `interpretation_drift 不低于 ${floor}，${costHint}。`
      );
    }
  }

  const recentMisreadTexts = (recentCausalTexts ?? []).slice(-3);
  const allRecentMisread =
    recentOutcomes.length >= 3 &&
    recentOutcomes.slice(-3).every((o) => o === 'misread');
  const allRecentCollapse =
    allRecentMisread &&
    recentMisreadTexts.length >= 3 &&
    recentMisreadTexts.every(hasGlobalCollapseNarrative);

  if (
    allRecentCollapse &&
    currentOutcome === 'misread' &&
    hasGlobalCollapseNarrative(currentCausalNarrative)
  ) {
    if (currentOraclePolarity === 'benign') {
      return (
        '【反螺旋纠偏】近期连续 misread 且全局生产恶化，与 benign 神谕极性不符。' +
        '请给出合理因果中间环节，或调整叙述使损害局部可逆；可产出 extension 或 misread，勿无理由灾难。'
      );
    }
    if (currentOraclePolarity === 'malign') {
      return (
        '【损害降级】近期连续负面后果。本轮可保持 misread，但须将损害降为局部、暂时性，' +
        '禁止绝收、土地板结或大规模死亡。'
      );
    }
    return (
      '【反螺旋纠偏】近期连续全局生产恶化。请降低损害规模或给出合理因果，' +
      '使困难局部、可逆。'
    );
  }

  return null;
}
