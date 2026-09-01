import { Router } from 'express';

import type {
  EvaluateStateResponse,
  GeneratedEvent,
  HiddenState,
  InterpretationDrift,
  InterpretationOutcome,
  Layer2Response,
  Layer3Response,
  MaturityStage,
  OracleSeed,
  TriggerReason,
  VillagerSpeech,
  WorldMaturity,
  WorldSnapshot,
} from '@shared/types.js';

import { pickRandomFallback } from '@shared/oracleFallbacks.js';
import { createInitialWorldMaturity } from '@shared/engine/maturity.js';
import { buildOutcomeRetryHint } from '@shared/engine/driftByMaturity.js';
import { detectUnmooredComplication } from '@shared/engine/narrativeAnchoring.js';
import { resolveOraclePolarity } from '@shared/engine/oraclePolarity.js';

import { chatWithRetry } from '../llm/deepseek.js';
import { LLM_MAX_TOKENS } from '../llm/tokens.js';

import { buildLayer2Prompt, buildLayer2SilencePrompt } from '../prompts/layer2.js';

import { buildHiddenStateEvalPrompt } from '../prompts/hiddenStateEval.js';

import { buildWorldMaturityEvalPrompt } from '../prompts/worldMaturityEval.js';

import { buildWorldSnapshotPrompt } from '../prompts/worldSnapshot.js';

import {
  buildChroniclePrompt,
  buildOracleSpeechPrompt,
  buildSilenceChroniclePrompt,
  buildSilenceEventVillagerPrompt,
  buildSilenceOracleSpeechPrompt,
  buildSilenceStatusVillagerPrompt,
  buildVillagerPrompt,
  buildMythicEchoVillagerPrompt,
} from '../prompts/layer3.js';

import {
  buildPlaceholderLayer2,
  buildPlaceholderLayer2Silence,
  buildPlaceholderLayer3,
  buildPlaceholderLayer3Silence,
  buildPlaceholderEvaluateState,
  buildPlaceholderWorldSnapshot,
  chronicleOutputSchema,
  evaluateStateRequestSchema,
  formatChronicleText,
  generateEventRequestSchema,
  generateChronicleRequestSchema,
  generateNarrativeRequestSchema,
  generateWorldSnapshotRequestSchema,
  resolvePostLayer2RequestSchema,
  hiddenStateEvalOutputSchema,
  mythicEchoVillagerRequestSchema,
  oracleSpeechOutputSchema,
  parseChronicleOutput,
  parseHiddenStateEval,
  parseLayer2Output,
  parseWorldMaturityEval,
  silenceStatusVillagersRequestSchema,
  villagerOutputSchema,
  worldMaturityEvalOutputSchema,
  worldSnapshotOutputSchema,
} from '../validators/schemas.js';

import {
  validateLayer2CausalNarratives,
  buildLayer2CausalContext,
  validateOracleSpeech,
  validateVillagerOutput,
  validateLayer2NoRepetition,
  validateLayer2PhraseVariety,
  validateCurrentOracleReferenced,
  validateWorldSnapshotGrowth,
  extractCausalOpening,
  NarrativeValidationError,
} from '../validators/narrativeValidation.js';

import { asyncHandler, createId } from '../middleware/errorHandler.js';

import { generateChronicleSuffix } from '../services/chronicleGeneration.js';
import { generateLayer3Narrative } from '../services/layer3Generation.js';
import { resolvePostLayer2Pipeline } from '../services/postLayer2Pipeline.js';

const router = Router();

function extractRecentOutcomes(
  causalChain: Array<{ interpretation_outcome?: InterpretationOutcome }>,
  limit = 5,
): InterpretationOutcome[] {
  return causalChain
    .map((e) => e.interpretation_outcome)
    .filter((o): o is InterpretationOutcome => o === 'extension' || o === 'misread')
    .slice(-limit);
}

function isSevereMisreadEvent(event: GeneratedEvent): boolean {
  const outcome = event.interpretation_outcome ?? 'misread';
  if (outcome !== 'misread') return false;
  return (
    event.interpretation_drift === 'high' || event.interpretation_drift === 'mythic'
  );
}

router.post(
  '/generate-event',
  asyncHandler(async (req, res) => {
    const body = generateEventRequestSchema.parse(req.body);
    const activeOracleWindow = body.activeOracleWindow as OracleSeed[];
    const oracleLibrary = (body.oracleLibrary ?? []) as OracleSeed[];
    const causalChain = body.causalChain ?? [];
    const lastMythicRound = body.lastMythicRound ?? null;
    const roundNumber = body.roundNumber;
    const recentEventSummaries = body.recentEventSummaries;
    const isSilenceRound = body.isSilenceRound === true;
    const currentOracleSeed = body.currentOracleSeed as OracleSeed | undefined;
    const maturityStage: MaturityStage =
      body.maturityStage ?? createInitialWorldMaturity().stage;
    const maturityOverall =
      body.maturityOverall ?? createInitialWorldMaturity().overall;
    const recentChainTexts = causalChain.map((e) => String(e.chainText ?? ''));
    const recentCausalOpenings = recentChainTexts
      .slice(-3)
      .map(extractCausalOpening)
      .filter(Boolean);
    const layer2Input = {
      activeOracleWindow,
      oracleLibrary,
      causalChain,
      roundNumber,
      lastMythicRound,
      recentEventSummaries,
      recentCausalOpenings,
      maturityStage,
    };
    const causalContext = buildLayer2CausalContext(
      activeOracleWindow,
      oracleLibrary,
      currentOracleSeed,
    );

    const recentOutcomes = extractRecentOutcomes(causalChain);

    let data: Layer2Response;
    try {
      const prompt = isSilenceRound
        ? buildLayer2SilencePrompt(layer2Input)
        : buildLayer2Prompt(layer2Input, currentOracleSeed!);

      data = await chatWithRetry(
        (retryHint) => [
          {
            role: 'system',
            content:
              '你是文明因果叙述者（女祭司口吻）。只输出 JSON，不要添加任何额外文字。' +
              (retryHint ? `\n${retryHint}` : ''),
          },
          { role: 'user', content: prompt },
        ],
        (raw) => {
          const parsed = parseLayer2Output(raw, {
            roundNumber,
            lastMythicRound,
            maturityStage,
            maturityOverall,
            recentOutcomes,
            currentOracleSeed,
          });
          validateLayer2CausalNarratives(parsed.events, causalContext);
          validateLayer2NoRepetition(
            parsed.events,
            recentChainTexts,
            recentEventSummaries ?? [],
          );
          for (const event of parsed.events) {
            validateLayer2PhraseVariety(
              event.causal_narrative,
              recentChainTexts,
            );
          }
          if (!isSilenceRound && currentOracleSeed) {
            for (const event of parsed.events) {
              validateCurrentOracleReferenced(
                event,
                currentOracleSeed.id,
                currentOracleSeed.oracle_text,
              );
            }
          }
          const primary = parsed.events[0]!;
          const oraclePolarity = currentOracleSeed
            ? resolveOraclePolarity(currentOracleSeed)
            : 'neutral';
          const anchoringHint = detectUnmooredComplication({
            causalNarrative: primary.causal_narrative,
            interpretationOutcome: primary.interpretation_outcome ?? 'misread',
            polarity: oraclePolarity,
          });
          if (anchoringHint) {
            throw new NarrativeValidationError(anchoringHint);
          }
          const quotaHint = buildOutcomeRetryHint({
            maturityStage,
            maturityOverall,
            recentOutcomes,
            recentCausalTexts: recentChainTexts,
            currentOutcome: primary.interpretation_outcome ?? 'misread',
            currentCausalNarrative: primary.causal_narrative,
            currentOraclePolarity: oraclePolarity,
          });
          if (quotaHint) {
            throw new NarrativeValidationError(quotaHint);
          }
          return parsed;
        },
        1,
        { maxTokens: LLM_MAX_TOKENS.layer2 },
      );
    } catch (err) {
      console.warn('[Layer2 fallback]', err);
      data = isSilenceRound
        ? buildPlaceholderLayer2Silence(activeOracleWindow, roundNumber)
        : buildPlaceholderLayer2(activeOracleWindow, currentOracleSeed!, roundNumber);
    }

    res.json({ ok: true, data });
  }),
);

router.post(
  '/generate-world-snapshot',
  asyncHandler(async (req, res) => {
    const body = generateWorldSnapshotRequestSchema.parse(req.body);
    const events = body.events as GeneratedEvent[];
    const activeOracleWindow = body.activeOracleWindow as OracleSeed[];
    const causalChain = body.causalChain ?? [];
    const previousSnapshotText = body.previousSnapshotText ?? null;

    let snapshot: WorldSnapshot;
    try {
      const result = await chatWithRetry(
        (retryHint) => [
          {
            role: 'system',
            content:
              '你是世界画像撰写者。只输出 JSON，不要添加任何额外文字。' +
              (retryHint ? `\n${retryHint}` : ''),
          },
          {
            role: 'user',
            content: buildWorldSnapshotPrompt({
              previousSnapshotText,
              activeOracleWindow,
              events,
              causalChain,
              roundNumber: body.roundNumber,
            }),
          },
        ],
        (raw) => {
          const parsed = worldSnapshotOutputSchema.parse(raw);
          validateWorldSnapshotGrowth({
            text: parsed.text,
            previousText: previousSnapshotText,
            roundNumber: body.roundNumber,
            events,
          });
          return parsed;
        },
        2,
        { maxTokens: LLM_MAX_TOKENS.snapshot },
      );

      snapshot = {
        id: createId('ws'),
        text: result.text,
        basedOnEventIds: body.eventIds,
        round: body.roundNumber,
      };
    } catch (err) {
      console.warn('[WorldSnapshot fallback]', err);
      snapshot = buildPlaceholderWorldSnapshot(
        previousSnapshotText,
        events,
        body.roundNumber,
        body.eventIds,
      );
    }

    res.json({ ok: true, data: snapshot });
  }),
);

router.post(
  '/evaluate-state',
  asyncHandler(async (req, res) => {
    const body = evaluateStateRequestSchema.parse(req.body);
    const events = body.events as GeneratedEvent[];
    const previousHiddenState = body.previousHiddenState as HiddenState | undefined;
    const previousMaturity = body.previousMaturity as WorldMaturity | undefined;
    const evalInput = {
      worldSnapshotText: body.worldSnapshotText,
      events,
      previousHiddenState,
      previousMaturity,
      roundNumber: body.roundNumber,
    };

    const systemBase = '你是文明状态评估器。只输出 JSON，不要添加任何额外文字。';

    let data: EvaluateStateResponse;
    try {
      const [hiddenRaw, maturityRaw] = await Promise.all([
        chatWithRetry(
          (retryHint) => [
            {
              role: 'system',
              content: systemBase + (retryHint ? `\n${retryHint}` : ''),
            },
            {
              role: 'user',
              content: buildHiddenStateEvalPrompt(evalInput),
            },
          ],
          (raw) => hiddenStateEvalOutputSchema.parse(raw),
          2,
          { maxTokens: LLM_MAX_TOKENS.eval },
        ),
        chatWithRetry(
          (retryHint) => [
            {
              role: 'system',
              content: systemBase + (retryHint ? `\n${retryHint}` : ''),
            },
            {
              role: 'user',
              content: buildWorldMaturityEvalPrompt(evalInput),
            },
          ],
          (raw) => worldMaturityEvalOutputSchema.parse(raw),
          2,
          { maxTokens: LLM_MAX_TOKENS.eval },
        ),
      ]);

      data = {
        hiddenState: parseHiddenStateEval(hiddenRaw, previousHiddenState),
        worldMaturity: parseWorldMaturityEval(maturityRaw, body.roundNumber),
      };
    } catch (err) {
      console.warn('[EvaluateState fallback]', err);
      data = buildPlaceholderEvaluateState(
        previousHiddenState,
        previousMaturity,
        body.roundNumber,
      );
    }

    res.json({ ok: true, data });
  }),
);

router.post(
  '/silence-status-villagers',
  asyncHandler(async (req, res) => {
    const body = silenceStatusVillagersRequestSchema.parse(req.body);
    const { unlockedPerspectives, consecutiveSilenceCount } = body;

    const systemBase =
      '只输出 JSON，不要添加任何额外文字。遵守叙事一致性锁。';

    let speeches: VillagerSpeech[];
    try {
      const result = await chatWithRetry(
        (retryHint) => [
          {
            role: 'system',
            content: systemBase + (retryHint ? `\n${retryHint}` : ''),
          },
          {
            role: 'user',
            content: buildSilenceStatusVillagerPrompt(
              unlockedPerspectives,
              consecutiveSilenceCount,
            ),
          },
        ],
        (raw) => villagerOutputSchema.parse(raw),
        2,
        { maxTokens: LLM_MAX_TOKENS.silence },
      );

      const now = Date.now();
      speeches = result.speeches.map((s, i) => ({
        id: createId('v'),
        text: s.text,
        perspective: s.perspective,
        triggeredAt: now + i,
        triggerReason: s.triggerReason,
      }));
    } catch (err) {
      console.warn('[Silence status villagers fallback]', err);
      const now = Date.now();
      speeches = unlockedPerspectives.slice(0, 2).map((p, i) => ({
        id: createId('v'),
        text:
          i === 0
            ? '天空安静了很久。老人们说，这是好事，说明我们没做错什么。'
            : '神沉默了。有些人开始怀疑，有些人却更加虔诚。',
        perspective: p,
        triggeredAt: now + i,
        triggerReason: '沉默状态' as const,
      }));
    }

    res.json({ ok: true, data: { speeches } });
  }),
);

router.post(
  '/generate-chronicle',
  asyncHandler(async (req, res) => {
    const body = generateChronicleRequestSchema.parse(req.body);
    const events = body.events as [GeneratedEvent, GeneratedEvent];
    const data = await generateChronicleSuffix({
      events,
      roundNumber: body.roundNumber,
      isSilenceRound: body.isSilenceRound === true,
    });
    res.json({ ok: true, data });
  }),
);

router.post(
  '/resolve-post-layer2',
  asyncHandler(async (req, res) => {
    const body = resolvePostLayer2RequestSchema.parse(req.body);
    const data = await resolvePostLayer2Pipeline({
      previousSnapshotText: body.previousSnapshotText ?? null,
      activeOracleWindow: body.activeOracleWindow as OracleSeed[],
      events: body.events as GeneratedEvent[],
      causalChain: body.causalChain ?? [],
      roundNumber: body.roundNumber,
      eventIds: body.eventIds,
      isSilenceRound: body.isSilenceRound === true,
      consecutiveSilenceCount: body.consecutiveSilenceCount ?? 0,
      isMythicRelease: body.isMythicRelease,
      includeSceneGuide: body.includeSceneGuide,
      currentOracleSeed: body.currentOracleSeed as OracleSeed | undefined,
      previousHiddenState: body.previousHiddenState as HiddenState | undefined,
      previousMaturity: body.previousMaturity as WorldMaturity,
      unlockedPerspectives: body.unlockedPerspectives,
      latestCausalNarrative: body.latestCausalNarrative,
      recommendExcludeCategories: body.recommendExcludeCategories,
    });
    res.json({ ok: true, data });
  }),
);

router.post(
  '/generate-narrative',
  asyncHandler(async (req, res) => {
    const body = generateNarrativeRequestSchema.parse(req.body);
    const currentOracleSeed = body.currentOracleSeed as OracleSeed | undefined;
    const events = body.events as [GeneratedEvent, GeneratedEvent];
    const worldSnapshotText =
      body.worldSnapshotText?.trim() || '荒原刚有人聚居，人们开始耕作';
    const { roundNumber, flags } = body;

    if (body.pregeneratedChronicle) {
      const data = await generateLayer3Narrative({
        currentOracleSeed,
        events,
        worldSnapshotText,
        roundNumber,
        flags,
        pregeneratedChronicle: {
          suffix: body.pregeneratedChronicle.suffix,
          relatedEventIndex: body.pregeneratedChronicle.relatedEventIndex ?? 0,
        },
      });
      res.json({ ok: true, data });
      return;
    }

    const {
      villagerCount,
      perspectives,
      isMythicRelease,
      includeSceneGuide,
      isSilenceRound,
      consecutiveSilenceCount = 0,
      maturityStageChanged,
      previousMaturityStage,
      newMaturityStage,
      currentMaturityStage,
      severeMisread = false,
      stageChanged,
      previousStage,
      newStage,
    } = flags;

    const effectiveSevereMisread =
      severeMisread || events.some(isSevereMisreadEvent);

    const oracleSpeechOptions = {
      isMythicRelease,
      includeSceneGuide,
      maturityStageChanged,
      previousMaturityStage,
      newMaturityStage,
      currentMaturityStage:
        currentMaturityStage ?? newMaturityStage ?? previousMaturityStage,
      severeMisread: effectiveSevereMisread,
      stageChanged,
      previousStage,
      newStage,
    };

    const systemBase =
      '只输出 JSON，不要添加任何额外文字。遵守叙事一致性锁。';

    const runWithFallback = async <T>(
      fn: () => Promise<T>,
      fallback: () => T,
    ): Promise<T> => {
      try {
        return await fn();
      } catch (err) {
        console.warn('[Layer3 sub-task fallback]', err);
        return fallback();
      }
    };

    const silenceFallback = () =>
      buildPlaceholderLayer3Silence(
        roundNumber,
        perspectives,
        consecutiveSilenceCount,
      );

    const [villagerResult, chronicleResult, oracleResult] = await Promise.all([
      runWithFallback(
        () =>
          chatWithRetry(
            (retryHint) => [
              {
                role: 'system',
                content: systemBase + (retryHint ? `\n${retryHint}` : ''),
              },
              {
                role: 'user',
                content: isSilenceRound
                  ? buildSilenceEventVillagerPrompt(
                      worldSnapshotText,
                      events,
                      perspectives,
                      villagerCount,
                    )
                  : buildVillagerPrompt(
                      worldSnapshotText,
                      events,
                      perspectives,
                      villagerCount,
                    ),
              },
            ],
            (raw) => {
              const parsed = villagerOutputSchema.parse(raw);
              validateVillagerOutput(parsed.speeches);
              return parsed;
            },
            2,
            { maxTokens: LLM_MAX_TOKENS.layer3 },
          ),
        () => ({
          speeches: (
            isSilenceRound
              ? silenceFallback()
              : buildPlaceholderLayer3(roundNumber, perspectives, villagerCount)
          ).villagerSpeeches.map((s) => ({
            text: s.text,
            perspective: s.perspective,
            triggerReason: s.triggerReason as '事件反应',
          })),
        }),
      ),

      runWithFallback(
        () =>
          chatWithRetry(
            (retryHint) => [
              {
                role: 'system',
                content: systemBase + (retryHint ? `\n${retryHint}` : ''),
              },
              {
                role: 'user',
                content: isSilenceRound
                  ? buildSilenceChroniclePrompt(events, roundNumber)
                  : buildChroniclePrompt(events, roundNumber),
              },
            ],
            (raw) => parseChronicleOutput(raw, roundNumber),
            2,
            { maxTokens: LLM_MAX_TOKENS.chronicle },
          ),
        () => ({
          suffix: isSilenceRound
            ? '天空沉寂，旧谕被重新解读。'
            : '世界在神谕下悄然偏移。',
          relatedEventIndex: 0,
        }),
      ),

      runWithFallback(
        () =>
          chatWithRetry(
            (retryHint) => [
              {
                role: 'system',
                content: systemBase + (retryHint ? `\n${retryHint}` : ''),
              },
              {
                role: 'user',
                content: isSilenceRound
                  ? buildSilenceOracleSpeechPrompt(
                      events,
                      worldSnapshotText,
                      consecutiveSilenceCount,
                      oracleSpeechOptions,
                    )
                  : buildOracleSpeechPrompt(
                      currentOracleSeed!,
                      events,
                      worldSnapshotText,
                      oracleSpeechOptions,
                    ),
              },
            ],
            (raw) => {
              const parsed = oracleSpeechOutputSchema.parse(raw);
              validateOracleSpeech(parsed.speech);
              return parsed;
            },
            2,
            { maxTokens: LLM_MAX_TOKENS.layer3 },
          ),
        () => ({
          speech: isSilenceRound
            ? silenceFallback().oracleSpeech
            : pickRandomFallback(),
        }),
      ),
    ]);

    const now = Date.now();
    const eventIndex = chronicleResult.relatedEventIndex ?? 0;

    const data: Layer3Response = {
      villagerSpeeches: villagerResult.speeches.map((s, i) => ({
        id: createId('v'),
        text: s.text,
        perspective: s.perspective,
        triggeredAt: now + i,
        triggerReason: s.triggerReason as TriggerReason,
      })),
      chronicle: {
        id: createId('c'),
        text: formatChronicleText(roundNumber, chronicleResult.suffix),
        relatedEventId: createId(`evt-${eventIndex}`),
        timestamp: now,
      },
      oracleSpeech: oracleResult.speech,
      traitDescriptions: [],
    };

    res.json({ ok: true, data });
  }),
);

router.post(
  '/mythic-echo-villager',
  asyncHandler(async (req, res) => {
    const body = mythicEchoVillagerRequestSchema.parse(req.body);
    const events = body.events as [GeneratedEvent, GeneratedEvent];
    const { perspective } = body;
    const worldSnapshotText =
      (req.body as { worldSnapshotText?: string }).worldSnapshotText ?? '';

    const systemBase =
      '只输出 JSON，不要添加任何额外文字。遵守叙事一致性锁。';

    let speech: VillagerSpeech;
    try {
      const result = await chatWithRetry(
        (retryHint) => [
          {
            role: 'system',
            content: systemBase + (retryHint ? `\n${retryHint}` : ''),
          },
          {
            role: 'user',
            content: buildMythicEchoVillagerPrompt(
              worldSnapshotText,
              events,
              perspective,
            ),
          },
        ],
        (raw) => {
          const parsed = villagerOutputSchema.parse(raw);
          validateVillagerOutput(parsed.speeches);
          return parsed;
        },
        2,
        { maxTokens: LLM_MAX_TOKENS.mythic },
      );

      const s = result.speeches[0]!;
      speech = {
        id: createId('v'),
        text: s.text,
        perspective: s.perspective,
        triggeredAt: Date.now(),
        triggerReason: '神话化回声',
      };
    } catch (err) {
      console.warn('[Mythic echo fallback]', err);
      speech = {
        id: createId('v'),
        text: '有些变化来得太快，快到来不及记住昨天。',
        perspective,
        triggeredAt: Date.now(),
        triggerReason: '神话化回声',
      };
    }

    res.json({ ok: true, data: { speech } });
  }),
);

export default router;
