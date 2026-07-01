import type {
  GeneratedEvent,
  Layer3Flags,
  Layer3Response,
  OracleSeed,
  TriggerReason,
} from '@shared/types.js';
import { pickRandomFallback } from '@shared/oracleFallbacks.js';

import { chatWithRetry } from '../llm/deepseek.js';
import { LLM_MAX_TOKENS } from '../llm/tokens.js';
import {
  buildOracleSpeechPrompt,
  buildSilenceEventVillagerPrompt,
  buildSilenceOracleSpeechPrompt,
  buildVillagerPrompt,
} from '../prompts/layer3.js';
import {
  buildPlaceholderLayer3,
  buildPlaceholderLayer3Silence,
  formatChronicleText,
  oracleSpeechOutputSchema,
  villagerOutputSchema,
} from '../validators/schemas.js';
import {
  validateOracleSpeech,
  validateVillagerOutput,
} from '../validators/narrativeValidation.js';
import { createId } from '../middleware/errorHandler.js';
import type { ChronicleSuffixResult } from './chronicleGeneration.js';

function isSevereMisreadEvent(event: GeneratedEvent): boolean {
  const outcome = event.interpretation_outcome ?? 'misread';
  if (outcome !== 'misread') return false;
  return (
    event.interpretation_drift === 'high' || event.interpretation_drift === 'mythic'
  );
}

export async function generateLayer3Narrative(input: {
  currentOracleSeed?: OracleSeed;
  events: [GeneratedEvent, GeneratedEvent];
  worldSnapshotText: string;
  roundNumber: number;
  flags: Layer3Flags;
  pregeneratedChronicle: ChronicleSuffixResult;
}): Promise<Layer3Response> {
  const {
    currentOracleSeed,
    events,
    worldSnapshotText,
    roundNumber,
    flags,
    pregeneratedChronicle,
  } = input;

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

  const [villagerResult, oracleResult] = await Promise.all([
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
  const eventIndex = pregeneratedChronicle.relatedEventIndex ?? 0;

  return {
    villagerSpeeches: villagerResult.speeches.map((s, i) => ({
      id: createId('v'),
      text: s.text,
      perspective: s.perspective,
      triggeredAt: now + i,
      triggerReason: s.triggerReason as TriggerReason,
    })),
    chronicle: {
      id: createId('c'),
      text: formatChronicleText(roundNumber, pregeneratedChronicle.suffix),
      relatedEventId: createId(`evt-${eventIndex}`),
      timestamp: now,
    },
    oracleSpeech: oracleResult.speech,
    traitDescriptions: [],
  };
}
