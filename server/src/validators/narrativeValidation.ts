import type { GeneratedEvent, InterpretationDrift, OracleSeed } from '@shared/types.js';
import {
  WORLD_SNAPSHOT_SUMMARY_MAX,
  WORLD_SNAPSHOT_SUPPLEMENT_MAX,
  WORLD_SNAPSHOT_TEXT_MAX,
} from '@shared/engine/config.js';

const BRIDGE_TRANSITION_RE =
  /逐渐被解读为|被解读为|最终变成了|理解成了|被他们理解成了/;

const CAUSAL_CONNECTOR_RE =
  /他们|人们|村落|长老|坊间|起初|后来|继而|于是|不料|竟|从此|渐渐|便|转而|最终|听闻|各执一词|分裂为|汇聚成|曲解|会错意|断章取义|穿凿附会|听岔|误以为/;

const EXTENSION_CONNECTOR_RE =
  /他们|人们|村落|长老|坊间|起初|后来|继而|于是|渐渐|从此|便|转而|最终|领会|效仿|添补|轮值|齐心|初成|汇聚成|奉行|落实|勒令|献祭|驱逐|压制|遵照|严行/;

const MISREAD_CONNECTOR_RE =
  /曲解|会错意|断章取义|穿凿附会|听岔|误以为|各执一词|断章|会错/;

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

export function validateOutcomeConsistency(event: GeneratedEvent): void {
  const outcome = event.interpretation_outcome ?? 'misread';
  if (outcome === 'extension' && event.interpretation_drift !== 'low') {
    throw new NarrativeValidationError(
      'extension 事件的 interpretation_drift 必须为 low',
    );
  }
}

export function validateLayer2CausalNarratives(
  events: GeneratedEvent[],
  context: Layer2CausalValidationContext,
): void {
  for (const event of events) {
    validateOutcomeConsistency(event);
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
      const outcome = event.interpretation_outcome ?? 'misread';
      const connectorRe =
        outcome === 'extension' ? EXTENSION_CONNECTOR_RE : CAUSAL_CONNECTOR_RE;
      if (!connectorRe.test(narrative)) {
        throw new NarrativeValidationError(
          outcome === 'extension'
            ? 'causal_narrative 缺少延伸叙事表述（如「领会」「效仿」「渐渐」）'
            : 'causal_narrative 缺少自然因果表述（如「他们」「继而」「于是」）',
        );
      }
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

function levenshteinRatio(a: string, b: string): number {
  if (a === b) return 1;
  const m = a.length;
  const n = b.length;
  if (m === 0 || n === 0) return 0;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0),
  );
  for (let i = 0; i <= m; i++) dp[i]![0] = i;
  for (let j = 0; j <= n; j++) dp[0]![j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i]![j] = Math.min(
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
        dp[i - 1]![j - 1]! + cost,
      );
    }
  }
  const dist = dp[m]![n]!;
  return 1 - dist / Math.max(m, n);
}

export function oracleMentionedInNarrative(
  oracleText: string,
  narrative: string,
): boolean {
  const o = oracleText.replace(/\s/g, '');
  if (!o) return false;
  if (o.length <= 2) return narrative.includes(o);
  for (let len = Math.min(4, o.length); len >= 2; len--) {
    for (let i = 0; i <= o.length - len; i++) {
      if (narrative.includes(o.slice(i, i + len))) return true;
    }
  }
  return false;
}

export function validateCurrentOracleReferenced(
  event: GeneratedEvent,
  currentSeedId: string,
  oracleText: string,
): void {
  if (!event.relatedOracleIds.includes(currentSeedId)) {
    throw new NarrativeValidationError(
      'relatedOracleIds 必须包含本轮新神谕 id',
    );
  }
  if (!oracleMentionedInNarrative(oracleText, event.causal_narrative)) {
    throw new NarrativeValidationError(
      'causal_narrative 须体现本轮新神谕的主题或措辞',
    );
  }
}

export function validateLayer2NoRepetition(
  events: GeneratedEvent[],
  recentChainTexts: string[],
  recentSummaries: string[],
): void {
  const recentChains = recentChainTexts.slice(-3);
  const summarySet = new Set(recentSummaries.map((s) => s.trim()));

  for (const event of events) {
    const summary = event.eventSummary.trim();
    if (summarySet.has(summary)) {
      throw new NarrativeValidationError(
        'eventSummary 与近期事件摘要重复，须描述本轮新变化',
      );
    }

    const narrative = event.causal_narrative.trim();
    for (const prev of recentChains) {
      const prevTrim = prev.trim();
      if (!prevTrim) continue;
      const prefixLen = Math.min(40, prevTrim.length, narrative.length);
      if (
        prefixLen >= 20 &&
        narrative.slice(0, prefixLen) === prevTrim.slice(0, prefixLen)
      ) {
        throw new NarrativeValidationError(
          'causal_narrative 与近期叙述开头重复，须只承接结局并写本轮新变化',
        );
      }
      if (levenshteinRatio(narrative, prevTrim) > 0.7) {
        throw new NarrativeValidationError(
          'causal_narrative 与近期叙述过于相似，须写出本轮新事件',
        );
      }
    }
  }
}

export function driftBandToLegacyNumber(drift: InterpretationDrift): number {
  switch (drift) {
    case 'low':
      return 0.1;
    case 'mid':
      return 0.3;
    case 'high':
      return 0.55;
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

export function extractCausalOpening(text: string): string {
  const chineseOnly = text.trim().replace(/[^\u4e00-\u9fff]/g, '');
  return chineseOnly.slice(0, 6);
}

const LAYER2_PHRASE_LIMITS = ['那句关于', '新谕落下', '新谕被'] as const;

const LOCATION_OPENING_RE = /^(村落|晨光|河畔|田埂|集市|夜议)里/;

export function validateLayer2PhraseVariety(
  narrative: string,
  recentNarratives: string[],
): void {
  const trimmed = narrative.trim();
  const recent = recentNarratives
    .map((n) => n.trim())
    .filter(Boolean)
    .slice(-2);

  const opening = trimmed.slice(0, 4);
  for (const prev of recent) {
    if (prev.slice(0, 4) === opening && opening.length >= 4) {
      throw new NarrativeValidationError(
        'causal_narrative 开场与前轮重复，须更换开头',
      );
    }
  }

  for (const phrase of LAYER2_PHRASE_LIMITS) {
    if (trimmed.includes(phrase) && recent.some((p) => p.includes(phrase))) {
      throw new NarrativeValidationError(
        `causal_narrative 模板短语「${phrase}」近期已使用，须换表述`,
      );
    }
  }

  if (LOCATION_OPENING_RE.test(trimmed)) {
    for (const prev of recent) {
      if (LOCATION_OPENING_RE.test(prev)) {
        throw new NarrativeValidationError(
          'causal_narrative 地点式开场近期已使用，须换开头',
        );
      }
    }
  }
}

const WORLD_SNAPSHOT_BRIDGE_RE =
  /在此基础上|与此同时|随着|继而|由此|此后/;

function textContainsSegment(haystack: string, needle: string, minLen = 4): boolean {
  const clean = needle.replace(/[^\u4e00-\u9fff]/g, '');
  if (clean.length < minLen) return true;
  for (let len = Math.min(8, clean.length); len >= minLen; len--) {
    for (let i = 0; i <= clean.length - len; i++) {
      if (haystack.includes(clean.slice(i, i + len))) return true;
    }
  }
  return false;
}

export interface WorldSnapshotValidationInput {
  text: string;
  previousText: string | null;
  roundNumber: number;
  events: Pick<GeneratedEvent, 'eventSummary' | 'causal_narrative'>[];
}

export function validateWorldSnapshotGrowth(
  input: WorldSnapshotValidationInput,
): void {
  const trimmed = input.text.trim();
  if (!trimmed) {
    throw new NarrativeValidationError('世界画像为空');
  }

  if (trimmed.length > WORLD_SNAPSHOT_TEXT_MAX) {
    throw new NarrativeValidationError(
      `世界画像全文超过${WORLD_SNAPSHOT_TEXT_MAX}字`,
    );
  }

  const prev = input.previousText?.trim() ?? '';
  if (input.roundNumber >= 2 && prev) {
    if (!WORLD_SNAPSHOT_BRIDGE_RE.test(trimmed)) {
      throw new NarrativeValidationError(
        '世界画像须含承接词（在此基础上、与此同时、随着等）',
      );
    }
  }

  const parts = trimmed.split(/\n\n+/);
  if (parts.length >= 2) {
    const summary = parts[0].trim();
    const supplement = parts[parts.length - 1].trim();
    if (summary.length > WORLD_SNAPSHOT_SUMMARY_MAX) {
      throw new NarrativeValidationError(
        `历史概括段超过${WORLD_SNAPSHOT_SUMMARY_MAX}字`,
      );
    }
    if (supplement.length > WORLD_SNAPSHOT_SUPPLEMENT_MAX) {
      throw new NarrativeValidationError(
        `本轮新变段超过${WORLD_SNAPSHOT_SUPPLEMENT_MAX}字`,
      );
    }
  }

  const event = input.events[0];
  if (!event) return;

  const hasSummary =
    textContainsSegment(trimmed, event.eventSummary) ||
    textContainsSegment(trimmed, event.causal_narrative);
  if (!hasSummary) {
    throw new NarrativeValidationError('世界画像须体现本轮事件变化');
  }
}

export function validateOracleSpeech(speech: string): void {
  if (!speech.trim()) {
    throw new NarrativeValidationError('神谕者发言为空');
  }
  if (speech.length > 100) {
    throw new NarrativeValidationError('神谕者发言超过100字');
  }
  const metaphorMatches = speech.match(/如[^，。]{1,12}[，,]/g);
  if (metaphorMatches && metaphorMatches.length >= 3) {
    throw new NarrativeValidationError(
      '神谕者发言比喻句过多，请用平实陈述句',
    );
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
