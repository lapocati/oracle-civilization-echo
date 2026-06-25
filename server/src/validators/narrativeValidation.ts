import type { GeneratedEvent, InterpretationDrift, OracleSeed } from '@shared/types.js';

const BRIDGE_TRANSITION_RE =
  /逐渐被解读为|被解读为|最终变成了|理解成了|被他们理解成了/;

const CAUSAL_CONNECTOR_RE =
  /他们|起初|后来|继而|于是|误以为|转而|渐渐|便|竟|从此|人们/;

const ACADEMIC_BANNED = [
  '由于',
  '导致',
  '基于',
  '因素',
  '认知失调',
  '语义漂移',
  '文化补偿',
  '系统性误解',
];

export class NarrativeValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NarrativeValidationError';
  }
}

export function validateExplanationBridge(nodeText: string): void {
  if (!nodeText.trim()) {
    throw new NarrativeValidationError('解释桥为空');
  }
  if (!BRIDGE_TRANSITION_RE.test(nodeText)) {
    throw new NarrativeValidationError(
      '解释桥缺少「逐渐被解读为/被解读为/最终变成了」等过渡表述',
    );
  }
  for (const word of ACADEMIC_BANNED) {
    if (nodeText.includes(word)) {
      throw new NarrativeValidationError(`解释桥含禁用学术用语：${word}`);
    }
  }
}

export function validateChronicleSuffix(
  roundNumber: number,
  suffix: string,
): void {
  const trimmed = suffix.trim();
  if (!trimmed) {
    throw new NarrativeValidationError('编年史后缀为空');
  }
  const prefix = `第${roundNumber}纪元，`;
  if (prefix.length + trimmed.length > 30) {
    throw new NarrativeValidationError(
      `编年史总字数超过30（前缀${prefix.length} + 后缀${trimmed.length}）`,
    );
  }
}

export function validateLayer2MemoryTrees(events: GeneratedEvent[]): void {
  for (const event of events) {
    const nodes = event.memoryTreeNodes;
    if (!nodes?.length) continue;
    const bridge = nodes.find((n) => n.isExplanationBridge);
    if (!bridge) {
      throw new NarrativeValidationError('记忆树缺少解释桥节点');
    }
    validateExplanationBridge(bridge.nodeText);
  }
}

export interface Layer2CausalValidationContext {
  allowedOracleIds: Set<string>;
  oracleTextsById: Map<string, string>;
}

function countOracleTextMatches(text: string, oracleTexts: string[]): number {
  let count = 0;
  for (const oracleText of oracleTexts) {
    const trimmed = oracleText.trim();
    if (trimmed.length >= 6 && text.includes(trimmed)) {
      count += 1;
    }
  }
  return count;
}

export function validateLayer2CausalNarratives(
  events: GeneratedEvent[],
  context: Layer2CausalValidationContext,
): void {
  for (const event of events) {
    const narrative = event.causal_narrative?.trim() ?? '';
    if (!narrative) {
      throw new NarrativeValidationError('causal_narrative 为空');
    }
    if (narrative.length > 150) {
      throw new NarrativeValidationError(
        `causal_narrative 超过150字（${narrative.length}）`,
      );
    }
    if (narrative.length < 20) {
      throw new NarrativeValidationError('causal_narrative 过短，缺少推导链');
    }
    for (const word of ACADEMIC_BANNED) {
      if (narrative.includes(word)) {
        throw new NarrativeValidationError(
          `causal_narrative 含禁用学术用语：${word}`,
        );
      }
    }
    if (!CAUSAL_CONNECTOR_RE.test(narrative)) {
      throw new NarrativeValidationError(
        'causal_narrative 缺少自然因果表述（如「他们」「继而」「于是」）',
      );
    }
    if (!event.relatedOracleIds?.length) {
      throw new NarrativeValidationError('relatedOracleIds 为空');
    }
    for (const id of event.relatedOracleIds) {
      if (!context.allowedOracleIds.has(id)) {
        throw new NarrativeValidationError(`relatedOracleIds 含非法 id：${id}`);
      }
    }
    const referencedTexts = event.relatedOracleIds
      .map((id) => context.oracleTextsById.get(id))
      .filter((t): t is string => Boolean(t));
    const fullQuoteCount = countOracleTextMatches(narrative, referencedTexts);
    if (fullQuoteCount >= 2) {
      throw new NarrativeValidationError(
        'causal_narrative 堆砌过多神谕原文，请用指代与推导改写',
      );
    }
    const allOracleTexts = [...context.oracleTextsById.values()];
    if (
      referencedTexts.length > 0 &&
      countOracleTextMatches(narrative, allOracleTexts) ===
        allOracleTexts.filter((t) => t.trim().length >= 6 && narrative.includes(t.trim()))
          .length &&
      narrative.length < 80
    ) {
      throw new NarrativeValidationError(
        'causal_narrative 疑似仅复述神谕，须写出推导过程',
      );
    }
  }
}

export function buildLayer2CausalContext(
  activeWindow: OracleSeed[],
  library: OracleSeed[],
  currentSeed?: OracleSeed,
): Layer2CausalValidationContext {
  const allowedOracleIds = new Set<string>();
  const oracleTextsById = new Map<string, string>();
  for (const seed of [...activeWindow, ...library, ...(currentSeed ? [currentSeed] : [])]) {
    allowedOracleIds.add(seed.id);
    oracleTextsById.set(seed.id, seed.oracle_text);
  }
  return { allowedOracleIds, oracleTextsById };
}

export function driftBandToLegacyNumber(drift: InterpretationDrift): number {
  switch (drift) {
    case 'low':
      return 0.15;
    case 'mid':
      return 0.45;
    case 'high':
      return 0.75;
    case 'mythic':
      return 0.95;
  }
}

export function validateVillagerOutput(
  speeches: { text: string; perspective: string }[],
): void {
  if (speeches.length === 0) {
    throw new NarrativeValidationError('村民发言为空');
  }
  for (const s of speeches) {
    if (!s.text.trim()) {
      throw new NarrativeValidationError('村民发言含空文本');
    }
    if (s.text.length > 60) {
      throw new NarrativeValidationError('村民发言超过60字');
    }
    if (!s.perspective.trim()) {
      throw new NarrativeValidationError('村民发言缺少视角');
    }
  }
}

export function validateOracleSpeech(speech: string): void {
  if (!speech.trim()) {
    throw new NarrativeValidationError('神谕者发言为空');
  }
}

export function buildConsistencyRetryHint(error: NarrativeValidationError): string {
  return `上次输出未通过叙事校验：${error.message}。请修正后严格按 JSON schema 重新输出。`;
}

export function collectAllowedTerms(
  currentSeed: OracleSeed | undefined,
  activeWindow: OracleSeed[],
  events: [GeneratedEvent, GeneratedEvent],
): string[] {
  const terms = new Set<string>();
  if (currentSeed) terms.add(currentSeed.oracle_text);
  for (const s of activeWindow) terms.add(s.oracle_text);
  for (const e of events) {
    terms.add(e.eventSummary);
    terms.add(e.misinterpretationRationale);
  }
  return [...terms];
}
