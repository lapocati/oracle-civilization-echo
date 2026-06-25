import { z } from 'zod';
import type {
  GeneratedEvent,
  HiddenStateKey,
  Layer2Response,
  Layer3Response,
  OracleCategory,
  OracleSeed,
  RecommendCard2,
  RecommendCard3,
  ValueAnchor,
} from '@shared/types.js';
import { clampDriftToBand, getDriftBand } from '@shared/engine/driftBands.js';
import { DRIFT_PRESSURE_CONFIG } from '@shared/engine/config.js';
import {
  ALL_TRAIT_PHRASES,
  getDefaultTraitsForDimensions,
} from '@shared/traitVocab.js';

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
});

const memoryTreeNodeSchema = z.object({
  seedId: z.string(),
  nodeText: z.string().min(1),
  isExplanationBridge: z.boolean(),
  isSilenceMarker: z.boolean().optional(),
});

const generatedEventSchema = z.object({
  eventSummary: z.string().min(1),
  misinterpretationRationale: z.string().min(1),
  memoryTreeNodes: z.array(memoryTreeNodeSchema).length(5),
  isMythicEvent: z.boolean(),
});

export const layer2OutputSchema = z.object({
  events: z.tuple([generatedEventSchema, generatedEventSchema]),
  delta: z.record(hiddenStateKeySchema, deltaDirectionSchema),
  interpretation_drift: z.number(),
  isMythicRelease: z.boolean(),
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
  suffix: z.string().max(30),
  relatedEventIndex: z.number().int().min(0).max(1).optional(),
});

export const oracleSpeechOutputSchema = z.object({
  speech: z.string().min(1),
});

export const traitOutputSchema = z.object({
  traitDescriptions: z.array(z.string()).min(2).max(4),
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
  return {
    ...parsed,
    intensity: clamp01(parsed.intensity),
  };
}

export function parseLayer2Output(
  raw: unknown,
  driftPressure = 0,
): Layer2Response {
  const parsed = layer2OutputSchema.parse(raw);
  const band = getDriftBand(driftPressure);
  const rawDrift = clamp01(parsed.interpretation_drift);
  const clampedDrift = clampDriftToBand(rawDrift, driftPressure);

  if (clampedDrift !== rawDrift) {
    console.warn(
      `[Layer2] interpretation_drift ${rawDrift} clamped to [${band.min}, ${band.max}] → ${clampedDrift}`,
    );
  }

  const isMythicRelease =
    driftPressure >= DRIFT_PRESSURE_CONFIG.high_threshold ||
    parsed.isMythicRelease;

  return {
    ...parsed,
    interpretation_drift: clampedDrift,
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

export function formatChronicleText(roundNumber: number, suffix: string): string {
  const prefix = `第${roundNumber}纪元，`;
  const maxSuffixLen = 30 - prefix.length;
  const trimmed = suffix.slice(0, Math.max(0, maxSuffixLen));
  return `${prefix}${trimmed}`;
}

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

export function buildPlaceholderMemoryTree(
  activeWindow: OracleSeed[],
  eventSummary: string,
  isSilenceRound = false,
): GeneratedEvent['memoryTreeNodes'] {
  const seeds = activeWindow.slice(-3);
  const nodes: GeneratedEvent['memoryTreeNodes'] = [];

  if (isSilenceRound) {
    nodes.push({
      seedId: 'silence',
      nodeText: '沉默',
      isExplanationBridge: false,
      isSilenceMarker: true,
    });
  }

  for (const s of seeds) {
    nodes.push({
      seedId: s.id,
      nodeText: s.oracle_text,
      isExplanationBridge: false,
    });
  }

  while (nodes.filter((n) => !n.isExplanationBridge).length < 4) {
    nodes.splice(isSilenceRound ? 1 : 0, 0, {
      seedId: 'placeholder',
      nodeText: '（历史神谕）',
      isExplanationBridge: false,
    });
  }

  const oracleNodes = nodes.filter((n) => !n.isExplanationBridge).slice(-4);
  const bridge = {
    seedId: 'bridge',
    nodeText: isSilenceRound
      ? `沉默被他们解读为"${eventSummary.slice(0, 20)}"`
      : `"${seeds[seeds.length - 1]?.oracle_text ?? activeWindow[activeWindow.length - 1]?.oracle_text ?? '神谕'}"逐渐被解读为"${eventSummary.slice(0, 20)}"`,
    isExplanationBridge: true,
  };
  return [...oracleNodes, bridge];
}

export function buildPlaceholderLayer2Silence(
  activeWindow: OracleSeed[],
  driftPressure: number,
): Layer2Response {
  const e1Summary = '人们开始回头翻找旧的神谕，试图从中读出新的意思。';
  const e2Summary = '祭司阶层在古卷中寻找沉默年代的解释。';
  const isMythic = driftPressure >= DRIFT_PRESSURE_CONFIG.high_threshold;
  return {
    events: [
      {
        eventSummary: e1Summary,
        misinterpretationRationale: '没有新谕时，文明对既有神谕过度发酵。',
        memoryTreeNodes: buildPlaceholderMemoryTree(
          activeWindow,
          e1Summary,
          true,
        ),
        isMythicEvent: isMythic,
      },
      {
        eventSummary: e2Summary,
        misinterpretationRationale: '沉默被解读为回到最初教诲的信号。',
        memoryTreeNodes: buildPlaceholderMemoryTree(
          activeWindow,
          e2Summary,
          true,
        ),
        isMythicEvent: isMythic,
      },
    ],
    delta: {},
    interpretation_drift: isMythic ? 0.95 : 0.35,
    isMythicRelease: isMythic,
  };
}

export function buildPlaceholderLayer2(
  activeWindow: OracleSeed[],
  currentSeed: OracleSeed,
): Layer2Response {
  const e1Summary = `人们开始以新的方式理解「${currentSeed.oracle_text}」。`;
  const e2Summary = `关于「${currentSeed.oracle_text}」的议论在村落间蔓延。`;
  return {
    events: [
      {
        eventSummary: e1Summary,
        misinterpretationRationale: '神谕被字面理解并付诸日常实践。',
        memoryTreeNodes: buildPlaceholderMemoryTree(activeWindow, e1Summary),
        isMythicEvent: false,
      },
      {
        eventSummary: e2Summary,
        misinterpretationRationale: '不同群体对同一神谕产生了分歧性解读。',
        memoryTreeNodes: buildPlaceholderMemoryTree(activeWindow, e2Summary),
        isMythicEvent: false,
      },
    ],
    delta: { [currentSeed.value_anchor]: '↑' as const },
    interpretation_drift: 0.35,
    isMythicRelease: false,
  };
}

export function buildPlaceholderLayer3(
  roundNumber: number,
  perspectives: string[],
): Pick<Layer3Response, 'villagerSpeeches' | 'chronicle' | 'oracleSpeech' | 'traitDescriptions'> {
  const now = Date.now();
  return {
    villagerSpeeches: perspectives.slice(0, 1).map((p, i) => ({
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
    oracleSpeech:
      '见证者，他们记住了你的话。只是忘记了你的本意。请降下下一条神谕。',
    traitDescriptions: getDefaultTraitsForDimensions(['秩序', '传统性', '信仰'], 3),
  };
}

export const normalizeRequestSchema = z.object({
  playerInput: z.string().min(1),
  semanticOrigin: z.enum(['preset', 'freeform']).optional(),
});

export function buildPlaceholderLayer3Silence(
  roundNumber: number,
  perspectives: string[],
  consecutiveSilenceCount: number,
): Pick<Layer3Response, 'villagerSpeeches' | 'chronicle' | 'oracleSpeech' | 'traitDescriptions'> {
  const now = Date.now();
  const oracleSpeech =
    consecutiveSilenceCount >= 5
      ? '已经很久了。我没有催促你的意思——你知道的，我可以等。只是他们已经开始忘记，曾经有一个声音在云后面。'
      : '他们等了你一整年。没有等到新的神谕，于是他们开始回头翻找旧的神谕——试图从中读出新的意思。见证者，你只是在观察，还是尚未决定？';

  return {
    villagerSpeeches: perspectives.slice(0, 1).map((p, i) => ({
      id: `v-silence-fallback-${now}-${i}`,
      text: '天空安静了很久。老人们说，这是好事。',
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
    traitDescriptions: getDefaultTraitsForDimensions(['传统性', '信仰', '秩序'], 3),
  };
}

export const generateEventRequestSchema = z
  .object({
    hiddenState: z.record(z.number()),
    activeOracleWindow: z.array(z.any()).max(4),
    currentOracleSeed: z.any().optional(),
    roundNumber: z.number().int().min(1),
    isSilenceRound: z.boolean().optional(),
  })
  .refine(
    (data) => data.isSilenceRound || data.currentOracleSeed != null,
    { message: 'currentOracleSeed required when not silence round' },
  );

export const generateNarrativeRequestSchema = z.object({
  currentOracleSeed: z.any().optional(),
  events: z.tuple([z.any(), z.any()]),
  hiddenState: z.record(z.number()),
  roundNumber: z.number().int().min(1),
  unlockedPerspectives: z.array(z.string()),
  traitDescriptions: z.array(z.string()).optional(),
  flags: z.object({
    villagerCount: z.number().int().min(1).max(3),
    perspectives: z.array(z.string()).min(1),
    isMythicRelease: z.boolean(),
    includeSceneGuide: z.boolean(),
    isSilenceRound: z.boolean().optional(),
    consecutiveSilenceCount: z.number().int().min(0).optional(),
  }),
});

export const silenceStatusVillagersRequestSchema = z.object({
  unlockedPerspectives: z.array(z.string()).min(1),
  consecutiveSilenceCount: z.number().int().min(0),
});

export const recommendCardsRequestSchema = z.object({
  activeOracleWindow: z.array(z.any()).max(4),
  traitDescriptions: z.array(z.string()),
  latestEventSummary: z.string().min(1),
  excludeCategories: z.array(oracleCategorySchema),
});

export type { HiddenStateKey };
