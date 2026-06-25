import type { GeneratedEvent, OracleSeed } from '@shared/types.js';

const BRIDGE_TRANSITION_RE =
  /逐渐被解读为|被解读为|最终变成了|理解成了|被他们理解成了/;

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
    const bridge = event.memoryTreeNodes.find((n) => n.isExplanationBridge);
    if (!bridge) {
      throw new NarrativeValidationError('记忆树缺少解释桥节点');
    }
    validateExplanationBridge(bridge.nodeText);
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
