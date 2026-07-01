import { z } from 'zod';
import type {
  GeneratedEvent,
  HiddenState,
  HiddenStateKey,
  InterpretationDrift,
  InterpretationOutcome,
  Layer2Response,
  Layer3Response,
  MaturityStage,
  OracleCategory,
  OracleSeed,
  RecommendCard2,
  RecommendCard3,
  ValueAnchor,
  WorldMaturity,
  WorldSnapshot,
} from '@shared/types.js';
import {
  INITIAL_WORLD_SNAPSHOT_TEXT,
  MYTHIC_MIN_ROUND_GAP,
  VALUE_ANCHORS,
  WORLD_SNAPSHOT_SUMMARY_MAX,
  WORLD_SNAPSHOT_SUPPLEMENT_MAX,
  WORLD_SNAPSHOT_TEXT_MAX,
} from '@shared/engine/config.js';
import { createInitialWorldMaturity, getMaturityStage } from '@shared/engine/maturity.js';
import {
  ALL_TRAIT_PHRASES,
  getDefaultTraitsForDimensions,
} from '@shared/traitVocab.js';
import {
  DRIFT_CAP_BY_MATURITY,
  downgradeDriftToCap,
  normalizeOutcome,
} from '@shared/engine/driftByMaturity.js';
import {
  isLeakedOracleText,
  isValidFreeOracleInput,
} from '@shared/engine/oracleInput.js';
import { inferOraclePolarity, resolveOraclePolarity } from '@shared/engine/oraclePolarity.js';
import { driftBandToLegacyNumber } from './narrativeValidation.js';

const oracleCategorySchema = z.enum([
  '生死观',
  '秩序观',
  '真理观',
  '幸福观',
  '权力观',
  '时间观',
  '美与超越',
  '苦难观',
]);

const valueAnchorSchema = z.enum([
  '自由',
  '秩序',
  '信仰',
  '生命价值',
  '集体主义',
  '好奇心',
  '战争倾向',
  '传统性',
]);

const deltaDirectionSchema = z.enum(['↑', '↓', '→']);

const hiddenStateKeySchema = z.enum([
  '自由',
  '秩序',
  '信仰',
  '生命价值',
  '集体主义',
  '好奇心',
  '战争倾向',
  '传统性',
  'drift_pressure',
]);

export const layer1OutputSchema = z.object({
  oracle_text: z.string().min(1),
  category: oracleCategorySchema,
  intensity: z.number(),
  semantic_origin: z.enum(['preset', 'freeform']),
  interpretation_scope: z.enum(['worldview', 'behavior', 'institution']),
  cognitive_operation: z.enum([
    'amplify',
    'suppress',
    'reframe',
    'sanctify',
    'question',
  ]),
  value_anchor: valueAnchorSchema,
  polarity: z.enum(['benign', 'malign', 'neutral']).optional(),
});

const interpretationDriftSchema = z.enum(['low', 'mid', 'high', 'mythic']);
const interpretationOutcomeSchema = z.enum(['extension', 'misread']);

const layer2EventSchema = z.object({
  eventSummary: z.string().min(1).max(30),
  causal_narrative: z.string().min(1).max(150),
  misinterpretationRationale: z.string().min(1),
  interpretation_outcome: interpretationOutcomeSchema.optional(),
  interpretation_drift: interpretationDriftSchema,
  relatedOracleIds: z.array(z.string()).min(1),
  isMythicEvent: z.boolean(),
});

export const layer2OutputSchema = z.object({
  events: z.array(layer2EventSchema).min(1).max(2),
});

const memoryTreeNodeSchema = z.object({
  seedId: z.string(),
  nodeText: z.string().min(1),
  isExplanationBridge: z.boolean(),
  isSilenceMarker: z.boolean().optional(),
});

/** @deprecated v8.0 — legacy Layer2 shape for Layer3 migration */
const legacyGeneratedEventSchema = z.object({
  eventSummary: z.string().min(1),
  misinterpretationRationale: z.string().min(1),
  memoryTreeNodes: z.array(memoryTreeNodeSchema).length(5),
  isMythicEvent: z.boolean(),
});

export const villagerOutputSchema = z.object({
  speeches: z
    .array(
      z.object({
        text: z.string().max(60),
        perspective: z.string(),
        triggerReason: z.enum([
          '事件反应',
          '极端状态',
          '高误解追加',
          '神话化回声',
          '沉默状态',
        ]),
      }),
    )
    .min(1)
    .max(3),
});

export const chronicleOutputSchema = z.object({
  suffix: z.string().min(1),
  relatedEventIndex: z.number().int().min(0).max(1).optional(),
});

export function parseChronicleOutput(raw: unknown, roundNumber: number) {
  const parsed = chronicleOutputSchema.parse(raw);
  const prefix = `第${roundNumber}纪元，`;
  if (prefix.length + parsed.suffix.length > 30) {
    throw new Error(
      `编年史总字数超过30（前缀${prefix.length} + 后缀${parsed.suffix.length}）`,
    );
  }
  return parsed;
}

export const oracleSpeechOutputSchema = z.object({
  speech: z.string().min(1).max(100),
});

/** @deprecated v8.0 */
export const traitOutputSchema = z.object({
  traitDescriptions: z.array(z.string()).min(2).max(4),
});

const maturityDimensionSchema = z.object({
  政治秩序: z.number().int().min(0).max(100),
  经济生产: z.number().int().min(0).max(100),
  文化信仰: z.number().int().min(0).max(100),
  社会凝聚: z.number().int().min(0).max(100),
  对外探索: z.number().int().min(0).max(100),
});

export const worldSnapshotOutputSchema = z.object({
  text: z.string().min(1).max(WORLD_SNAPSHOT_TEXT_MAX),
});

export const hiddenStateEvalOutputSchema = z.object({
  自由: z.number().int().min(0).max(100),
  秩序: z.number().int().min(0).max(100),
  信仰: z.number().int().min(0).max(100),
  生命价值: z.number().int().min(0).max(100),
  集体主义: z.number().int().min(0).max(100),
  好奇心: z.number().int().min(0).max(100),
  战争倾向: z.number().int().min(0).max(100),
  传统性: z.number().int().min(0).max(100),
});

export const worldMaturityEvalOutputSchema = z.object({
  overall: z.number().int().min(0).max(100),
  dimensions: maturityDimensionSchema,
});

export const recommendCard2Schema = z.object({
  recommended_oracle: z.string().max(20),
  seed_oracle_id: z.string(),
  relation: z.enum(['deepen', 'revise', 'generalize']),
  rationale: z.string(),
  category: oracleCategorySchema.optional(),
});

export const recommendCard3Schema = z.object({
  recommended_oracle: z.string().max(20),
  responds_to: z.string(),
  stance: z.enum(['reinforce', 'counterbalance']),
  rationale: z.string(),
  category: oracleCategorySchema.optional(),
});

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n));
}

export function parseLayer1Output(raw: unknown) {
  const parsed = layer1OutputSchema.parse(raw);
  if (isLeakedOracleText(parsed.oracle_text)) {
    throw new Error('oracle_text 含无效占位内容');
  }
  const polarity =
    parsed.polarity ??
    inferOraclePolarity({
      oracle_text: parsed.oracle_text,
      intensity: parsed.intensity,
      cognitive_operation: parsed.cognitive_operation,
    });
  return {
    ...parsed,
    intensity: clamp01(parsed.intensity),
    polarity,
  };
}

export interface ParseLayer2Context {
  roundNumber: number;
  lastMythicRound: number | null;
  maturityStage: MaturityStage;
  maturityOverall?: number;
  recentOutcomes?: InterpretationOutcome[];
  currentOracleSeed?: OracleSeed;
}

function canUseMythic(roundNumber: number, lastMythicRound: number | null): boolean {
  if (lastMythicRound == null) return true;
  return roundNumber - lastMythicRound >= MYTHIC_MIN_ROUND_GAP;
}

function normalizeLayer2Event(
  event: z.infer<typeof layer2EventSchema>,
  context: ParseLayer2Context,
  priorOutcomesInBatch: InterpretationOutcome[],
): GeneratedEvent {
  let drift: InterpretationDrift = event.interpretation_drift;
  let isMythic = event.isMythicEvent;
  let outcome: InterpretationOutcome =
    event.interpretation_outcome ?? 'misread';

  if (drift === 'mythic' && !canUseMythic(context.roundNumber, context.lastMythicRound)) {
    console.warn(
      `[Layer2] mythic downgraded to high (round ${context.roundNumber}, last mythic ${context.lastMythicRound})`,
    );
    drift = 'high';
    isMythic = false;
  }

  const maturityCap = DRIFT_CAP_BY_MATURITY[context.maturityStage];
  const capped = downgradeDriftToCap(drift, maturityCap);
  if (capped !== drift) {
    console.warn(
      `[Layer2] drift ${drift} downgraded to ${capped} (maturity ${context.maturityStage})`,
    );
    drift = capped;
    isMythic = false;
  }

  const recentOutcomes = [
    ...(context.recentOutcomes ?? []),
    ...priorOutcomesInBatch,
  ];
  const normalized = normalizeOutcome({
    outcome,
    drift,
    causalNarrative: event.causal_narrative,
    maturityStage: context.maturityStage,
    maturityOverall: context.maturityOverall,
    recentOutcomes,
    currentOracleSeed: context.currentOracleSeed,
  });
  if (normalized.flipped) {
    console.warn(`[Layer2] outcome flipped: ${normalized.reason}`);
  }
  outcome = normalized.outcome;
  drift = normalized.drift;

  if (drift === 'mythic') {
    isMythic = true;
  } else {
    isMythic = false;
  }

  return {
    eventSummary: event.eventSummary,
    causal_narrative: event.causal_narrative,
    misinterpretationRationale: event.misinterpretationRationale,
    interpretation_outcome: outcome,
    interpretation_drift: drift,
    relatedOracleIds: event.relatedOracleIds,
    isMythicEvent: isMythic,
    memoryTreeNodes: [],
  };
}

export function parseLayer2Output(
  raw: unknown,
  context: ParseLayer2Context,
): Layer2Response {
  const parsed = layer2OutputSchema.parse(raw);
  const priorOutcomes: InterpretationOutcome[] = [];
  const events = parsed.events.map((e) => {
    const normalized = normalizeLayer2Event(e, context, priorOutcomes);
    priorOutcomes.push(normalized.interpretation_outcome);
    return normalized;
  });
  const primaryDrift = events[0]!.interpretation_drift;
  const isMythicRelease = events.some((e) => e.interpretation_drift === 'mythic');

  return {
    events,
    delta: {},
    interpretation_drift: driftBandToLegacyNumber(primaryDrift),
    isMythicRelease,
  };
}

export function sanitizeTraits(
  traits: string[],
  dominantDimensions: ValueAnchor[],
): string[] {
  const valid = traits.filter((t) => ALL_TRAIT_PHRASES.includes(t));
  if (valid.length >= 2) return valid.slice(0, 4);
  return getDefaultTraitsForDimensions(dominantDimensions, 3);
}

export function getDominantDimensions(
  hiddenState: Record<string, number>,
): ValueAnchor[] {
  const dims: ValueAnchor[] = [
    '自由',
    '秩序',
    '信仰',
    '生命价值',
    '集体主义',
    '好奇心',
    '战争倾向',
    '传统性',
  ];
  return [...dims].sort(
    (a, b) => (hiddenState[b] ?? 0) - (hiddenState[a] ?? 0),
  );
}

import { formatChronicleText } from '@shared/engine/chronicle.js';

export { formatChronicleText };

export function inferCategoryFromText(text: string): OracleCategory {
  const keywords: Array<[OracleCategory, string[]]> = [
    ['生死观', ['死亡', '生命', '牺牲', '存续']],
    ['秩序观', ['秩序', '规则', '律法', '自由', '集体']],
    ['真理观', ['真理', '知识', '质疑', '信仰']],
    ['幸福观', ['幸福', '快乐', '欲望', '满足']],
    ['权力观', ['权力', '统治', '服从']],
    ['时间观', ['过去', '未来', '时间', '传统']],
    ['美与超越', ['美', '艺术', '神圣', '超越']],
    ['苦难观', ['苦难', '痛苦', '试炼', '报应']],
  ];
  for (const [cat, words] of keywords) {
    if (words.some((w) => text.includes(w))) return cat;
  }
  return '秩序观';
}

export { legacyGeneratedEventSchema as generatedEventSchema };

export function buildPlaceholderLayer2Silence(
  activeWindow: OracleSeed[],
  roundNumber: number,
): Layer2Response {
  const anchor = activeWindow[activeWindow.length - 1];
  const relatedIds = anchor ? [anchor.id] : [];
  const event: GeneratedEvent = {
    eventSummary: '沉默间，村民自发轮值守田。',
    causal_narrative:
      '天空沉寂数日后，长老们召集青年按旧谕轮值田间。继而邻里效仿，添补了荒地的苗，渐渐稳住了一季的收成。',
    misinterpretationRationale: '无新谕时，旧谕被延伸为互助生产的日常安排。',
    interpretation_outcome: 'extension',
    interpretation_drift: 'low',
    relatedOracleIds: relatedIds,
    isMythicEvent: false,
    memoryTreeNodes: [],
  };
  return {
    events: [event],
    delta: {},
    interpretation_drift: driftBandToLegacyNumber('low'),
    isMythicRelease: false,
  };
}

export function buildPlaceholderLayer2(
  activeWindow: OracleSeed[],
  currentSeed: OracleSeed,
  roundNumber = 1,
): Layer2Response {
  const polarity = resolveOraclePolarity(currentSeed);
  const anchor = currentSeed.value_anchor || currentSeed.oracle_text.slice(0, 6);

  if (polarity === 'malign') {
    const malignNarratives = [
      `祭典前，长老听岔了${anchor}之谕，只敢在村口象征性献出一捧谷物，众人畏惧拖延，几户人家短期缺粮。`,
      `坊间曲解${anchor}之意，各执一词，仅勒令弱者迁往荒坡，村落气氛压抑。`,
      `夜议时，有人穿凿附会${anchor}，青年畏惧不敢全力执行，礼俗在犹豫中留下局部损耗。`,
    ];
    const malignSummaries = [
      '新谕被畏惧曲解，局部损耗。',
      '曲解新谕，弱者受压。',
      '穿凿附会，执行缩水。',
    ];
    const idx = roundNumber % malignNarratives.length;
    const event: GeneratedEvent = {
      eventSummary: malignSummaries[idx]!,
      causal_narrative: malignNarratives[idx]!.slice(0, 150),
      misinterpretationRationale: '恶意神谕被畏惧曲解，执行缩水，害处局部可控。',
      interpretation_outcome: 'misread',
      interpretation_drift: 'low',
      relatedOracleIds: [currentSeed.id],
      isMythicEvent: false,
      memoryTreeNodes: [],
    };
    return {
      events: [event],
      delta: {},
      interpretation_drift: driftBandToLegacyNumber('low'),
      isMythicRelease: false,
    };
  }

  const templates = [
    `长老们将${anchor}写入村约，壮丁轮值修墙，礼俗由此初成。`,
    `神谕传至村中，众人围绕${anchor}商议，继而效仿落实，协作渐成惯例。`,
    `田埂上，人们按${anchor}的指引分工，添补了未尽的劳作，轮值之习自此确立。`,
    `夜议时，长老宣读新旨，众人领会${anchor}之意，村规在合力中悄然生长。`,
  ];
  const causal = templates[roundNumber % templates.length]!;
  const summaries = [
    `${anchor}被写入村约，礼俗初成。`,
    `众人落实${anchor}，协作成惯例。`,
    `按${anchor}分工，轮值之习确立。`,
    `领会新旨，村规悄然生长。`,
  ];
  const event: GeneratedEvent = {
    eventSummary: summaries[roundNumber % summaries.length]!,
    causal_narrative: causal.slice(0, 150),
    misinterpretationRationale: '神谕意图被正确延伸为可执行的日常实践。',
    interpretation_outcome: 'extension',
    interpretation_drift: 'low',
    relatedOracleIds: [currentSeed.id],
    isMythicEvent: false,
    memoryTreeNodes: [],
  };
  return {
    events: [event],
    delta: {},
    interpretation_drift: driftBandToLegacyNumber('low'),
    isMythicRelease: false,
  };
}

export function parseHiddenStateEval(
  raw: unknown,
  previous?: HiddenState,
): HiddenState {
  const parsed = hiddenStateEvalOutputSchema.parse(raw);
  return {
    ...parsed,
    drift_pressure: previous?.drift_pressure ?? 0,
  };
}

export function parseWorldMaturityEval(
  raw: unknown,
  roundNumber: number,
): WorldMaturity {
  const parsed = worldMaturityEvalOutputSchema.parse(raw);
  return {
    overall: parsed.overall,
    dimensions: parsed.dimensions,
    stage: getMaturityStage(parsed.overall) as MaturityStage,
    round: roundNumber,
  };
}

export function buildPlaceholderWorldSnapshot(
  previousSnapshotText: string | null | undefined,
  events: GeneratedEvent[],
  roundNumber: number,
  eventIds: string[],
): WorldSnapshot {
  const base = previousSnapshotText?.trim() || INITIAL_WORLD_SNAPSHOT_TEXT;
  const summary = base.slice(0, WORLD_SNAPSHOT_SUMMARY_MAX);
  const delta =
    events[0]?.causal_narrative?.slice(0, WORLD_SNAPSHOT_SUPPLEMENT_MAX) ??
    '村落悄然变化';
  const bridge = roundNumber >= 2 ? '在此基础上，' : '';
  const supplement = `${bridge}${delta}`.slice(0, WORLD_SNAPSHOT_SUPPLEMENT_MAX);
  const text = `${summary}\n\n${supplement}`.slice(0, WORLD_SNAPSHOT_TEXT_MAX);
  return {
    id: `ws-fallback-${Date.now()}`,
    text,
    basedOnEventIds: eventIds,
    round: roundNumber,
  };
}

export function buildPlaceholderEvaluateState(
  previousHiddenState: HiddenState | undefined,
  previousMaturity: WorldMaturity | undefined,
  roundNumber: number,
): { hiddenState: HiddenState; worldMaturity: WorldMaturity } {
  const hiddenState: HiddenState = previousHiddenState
    ? { ...previousHiddenState }
    : ({
        ...Object.fromEntries(VALUE_ANCHORS.map((d) => [d, 50])),
        drift_pressure: 0,
      } as HiddenState);
  const worldMaturity =
    previousMaturity ?? createInitialWorldMaturity(roundNumber);
  return { hiddenState, worldMaturity };
}

export function buildPlaceholderLayer3(
  roundNumber: number,
  perspectives: string[],
  villagerCount = 2,
): Pick<Layer3Response, 'villagerSpeeches' | 'chronicle' | 'oracleSpeech' | 'traitDescriptions'> {
  const now = Date.now();
  return {
    villagerSpeeches: perspectives.slice(0, villagerCount).map((p, i) => ({
      id: `v-fallback-${now}-${i}`,
      text: '变化来得比预想更快，我还不知道这意味着什么。',
      perspective: p,
      triggeredAt: now,
      triggerReason: '事件反应' as const,
    })),
    chronicle: {
      id: `c-fallback-${now}`,
      text: formatChronicleText(roundNumber, '世界在神谕下悄然偏移。'),
      relatedEventId: '',
      timestamp: now,
    },
    oracleSpeech: '我见证他们记住了你的话，却未必记得本意。请降下下一条神谕。',
    traitDescriptions: [],
  };
}

export const normalizeRequestSchema = z
  .object({
    playerInput: z.string().min(1),
    semanticOrigin: z.enum(['preset', 'freeform']).optional(),
  })
  .superRefine((data, ctx) => {
    const origin = data.semanticOrigin ?? 'freeform';
    if (origin === 'freeform' && !isValidFreeOracleInput(data.playerInput)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          '自由神谕须为 1–9 字且含至少 2 个汉字，不能为纯符号或数字',
      });
    }
  });

export function buildPlaceholderLayer3Silence(
  roundNumber: number,
  perspectives: string[],
  consecutiveSilenceCount: number,
): Pick<Layer3Response, 'villagerSpeeches' | 'chronicle' | 'oracleSpeech' | 'traitDescriptions'> {
  const now = Date.now();
  const oracleSpeech =
    consecutiveSilenceCount >= 5
      ? '已经很久了。我没有催促——只是他们开始忘记，云后面曾经有一个声音。'
      : '他们等了一整年，没有新谕，便回头翻找旧谕。见证者，你只是在观察，还是尚未决定？';

  return {
    villagerSpeeches: perspectives.slice(0, 2).map((p, i) => ({
      id: `v-silence-fallback-${now}-${i}`,
      text:
        i === 0
          ? '天空安静了很久。老人们说，这是好事。'
          : '神沉默了。有些人开始怀疑，有些人却更加虔诚。',
      perspective: p,
      triggeredAt: now,
      triggerReason: '事件反应' as const,
    })),
    chronicle: {
      id: `c-silence-fallback-${now}`,
      text: formatChronicleText(roundNumber, '天空沉寂，旧谕被重新解读。'),
      relatedEventId: '',
      timestamp: now,
    },
    oracleSpeech,
    traitDescriptions: [],
  };
}

export const generateEventRequestSchema = z
  .object({
    hiddenState: z.record(z.number()).optional(),
    activeOracleWindow: z.array(z.any()).max(4),
    oracleLibrary: z.array(z.any()).optional(),
    causalChain: z.array(z.any()).optional(),
    lastMythicRound: z.number().int().min(1).nullable().optional(),
    recentEventSummaries: z.array(z.string()).optional(),
    currentOracleSeed: z.any().optional(),
    roundNumber: z.number().int().min(1),
    isSilenceRound: z.boolean().optional(),
    maturityStage: z.enum(['萌芽', '成长', '繁荣', '神话']).optional(),
    maturityOverall: z.number().min(0).max(100).optional(),
  })
  .refine(
    (data) => data.isSilenceRound || data.currentOracleSeed != null,
    { message: 'currentOracleSeed required when not silence round' },
  );

export const generateWorldSnapshotRequestSchema = z.object({
  previousSnapshotText: z.string().nullable().optional(),
  activeOracleWindow: z.array(z.any()).max(4),
  events: z.array(z.any()).min(1).max(2),
  causalChain: z.array(z.any()).optional(),
  roundNumber: z.number().int().min(1),
  eventIds: z.array(z.string()).min(1),
});

export const evaluateStateRequestSchema = z.object({
  worldSnapshotText: z.string().min(1),
  events: z.array(z.any()).min(1).max(2),
  previousHiddenState: z.record(z.number()).optional(),
  previousMaturity: z.any().optional(),
  roundNumber: z.number().int().min(1),
  isSilenceRound: z.boolean().optional(),
});

export const generateNarrativeRequestSchema = z.object({
  currentOracleSeed: z.any().optional(),
  events: z.tuple([z.any(), z.any()]),
  hiddenState: z.record(z.number()).optional(),
  roundNumber: z.number().int().min(1),
  unlockedPerspectives: z.array(z.string()),
  traitDescriptions: z.array(z.string()).optional(),
  worldSnapshotText: z.string().optional(),
  causalNarrative: z.string().optional(),
  pregeneratedChronicle: z
    .object({
      suffix: z.string().min(1),
      relatedEventIndex: z.number().int().min(0).max(1).optional(),
    })
    .optional(),
  flags: z.object({
    villagerCount: z.number().int().min(1).max(3),
    perspectives: z.array(z.string()).min(1),
    isMythicRelease: z.boolean(),
    includeSceneGuide: z.boolean(),
    isSilenceRound: z.boolean().optional(),
    consecutiveSilenceCount: z.number().int().min(0).optional(),
    includeMythicEcho: z.boolean().optional(),
    mythicEchoPerspective: z.string().optional(),
    maturityStageChanged: z.boolean().optional(),
    previousMaturityStage: z
      .enum(['萌芽', '成长', '繁荣', '神话'])
      .optional(),
    newMaturityStage: z.enum(['萌芽', '成长', '繁荣', '神话']).optional(),
    currentMaturityStage: z.enum(['萌芽', '成长', '繁荣', '神话']).optional(),
    severeMisread: z.boolean().optional(),
    stageChanged: z.boolean().optional(),
    previousStage: z.string().optional(),
    newStage: z.string().optional(),
    titleRationale: z.string().optional(),
  }),
});

export const generateChronicleRequestSchema = z.object({
  events: z.tuple([z.any(), z.any()]),
  roundNumber: z.number().int().min(1),
  isSilenceRound: z.boolean().optional(),
});

export const resolvePostLayer2RequestSchema = z.object({
  previousSnapshotText: z.string().nullable().optional(),
  activeOracleWindow: z.array(z.any()).max(4),
  events: z.array(z.any()).min(1).max(2),
  causalChain: z.array(z.any()).optional(),
  roundNumber: z.number().int().min(1),
  eventIds: z.array(z.string()).min(1),
  isSilenceRound: z.boolean().optional(),
  consecutiveSilenceCount: z.number().int().min(0).optional(),
  isMythicRelease: z.boolean(),
  includeSceneGuide: z.boolean(),
  currentOracleSeed: z.any().optional(),
  previousHiddenState: z.record(z.number()).optional(),
  previousMaturity: z.any(),
  unlockedPerspectives: z.array(z.string()).min(1),
  latestCausalNarrative: z.string(),
  recommendExcludeCategories: z.array(oracleCategorySchema),
});

export const silenceStatusVillagersRequestSchema = z.object({
  unlockedPerspectives: z.array(z.string()).min(1),
  consecutiveSilenceCount: z.number().int().min(0),
});

export const mythicEchoVillagerRequestSchema = z.object({
  events: z.tuple([z.any(), z.any()]),
  perspective: z.string().min(1),
  unlockedPerspectives: z.array(z.string()).min(1),
});

export const recommendCardsRequestSchema = z
  .object({
    activeOracleWindow: z.array(z.any()).max(4),
    traitDescriptions: z.array(z.string()).optional(),
    latestEventSummary: z.string().optional(),
    worldSnapshotText: z.string().optional(),
    latestCausalNarrative: z.string().optional(),
    excludeCategories: z.array(oracleCategorySchema),
  })
  .refine(
    (data) =>
      (data.worldSnapshotText != null && data.latestCausalNarrative != null) ||
      (data.traitDescriptions != null && data.latestEventSummary != null),
    {
      message:
        'worldSnapshotText + latestCausalNarrative required (or legacy traitDescriptions + latestEventSummary)',
    },
  );

export type { HiddenStateKey };
