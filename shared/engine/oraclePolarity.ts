import type {
  CognitiveOperation,
  OraclePolarity,
  OracleSeed,
} from '../types.js';

const MALIGN_KEYWORDS = [
  '血祭',
  '焚毁',
  '烧尽',
  '驱逐',
  '献祭',
  '压制',
  '毁灭',
  '奴役',
  '屠杀',
  '榨干',
  '屠戮',
  '诅咒',
  '献人头',
  '活人祭',
  '弱肉强食',
  '以血',
  '殉祭',
] as const;

const BENIGN_KEYWORDS = [
  '赐福',
  '团结',
  '丰收',
  '互助',
  '休耕',
  '滋养',
  '公平',
  '礼让',
  '勤劳',
  '协作',
  '聚居',
  '节庆',
  '分享',
  '敬老',
  '诚实',
  '储粮',
  '灌溉',
  '筑屋',
  '修路',
  '传授',
] as const;

export function isAntagonisticOracle(
  seed: Pick<OracleSeed, 'intensity' | 'cognitive_operation'> | undefined,
): boolean {
  if (!seed) return false;
  return seed.intensity >= 0.7 || seed.cognitive_operation === 'suppress';
}

function textMatchesAny(text: string, keywords: readonly string[]): boolean {
  return keywords.some((kw) => text.includes(kw));
}

export function inferOraclePolarity(
  seed: Pick<
    OracleSeed,
    'oracle_text' | 'intensity' | 'cognitive_operation'
  >,
): OraclePolarity {
  const text = seed.oracle_text;

  if (isAntagonisticOracle(seed) || textMatchesAny(text, MALIGN_KEYWORDS)) {
    return 'malign';
  }

  const isConstructiveOp: CognitiveOperation[] = ['sanctify', 'amplify'];
  if (
    isConstructiveOp.includes(seed.cognitive_operation) &&
    seed.intensity < 0.55 &&
    textMatchesAny(text, BENIGN_KEYWORDS)
  ) {
    return 'benign';
  }

  if (textMatchesAny(text, BENIGN_KEYWORDS)) {
    return 'benign';
  }

  return 'neutral';
}

/** 解析极性：优先用已持久化值，否则推断 */
export function resolveOraclePolarity(
  seed: Pick<
    OracleSeed,
    'oracle_text' | 'intensity' | 'cognitive_operation' | 'polarity'
  >,
): OraclePolarity {
  return seed.polarity ?? inferOraclePolarity(seed);
}

/** 确保 seed 带有 polarity 字段 */
export function withOraclePolarity<T extends OracleSeed>(seed: T): T & { polarity: OraclePolarity } {
  return {
    ...seed,
    polarity: resolveOraclePolarity(seed),
  };
}
