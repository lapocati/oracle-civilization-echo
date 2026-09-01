import type {
  CausalChainEntry,
  EvaluateStateResponse,
  GeneratedEvent,
  HiddenState,
  Layer3Response,
  OracleCategory,
  OracleSeed,
  RecommendCardsResponse,
  WorldMaturity,
  WorldSnapshot,
} from '@shared/types.js';
import {
  computeVillagerCount,
  isSevereMisread,
  padEventsForLayer3,
  pickPerspectivesForRound,
} from '@shared/engine/layer3Scheduling.js';

import { chatWithRetry } from '../llm/deepseek.js';
import { LLM_MAX_TOKENS } from '../llm/tokens.js';
import { buildHiddenStateEvalPrompt } from '../prompts/hiddenStateEval.js';
import { buildWorldMaturityEvalPrompt } from '../prompts/worldMaturityEval.js';
import { buildWorldSnapshotPrompt } from '../prompts/worldSnapshot.js';
import {
  buildPlaceholderEvaluateState,
  buildPlaceholderWorldSnapshot,
  hiddenStateEvalOutputSchema,
  parseHiddenStateEval,
  parseWorldMaturityEval,
  worldMaturityEvalOutputSchema,
  worldSnapshotOutputSchema,
} from '../validators/schemas.js';
import { validateWorldSnapshotGrowth } from '../validators/narrativeValidation.js';
import { createId } from '../middleware/errorHandler.js';
import { generateChronicleSuffix } from './chronicleGeneration.js';
import { generateLayer3Narrative } from './layer3Generation.js';
import { fetchRecommendCards } from './recommendCards.js';

export interface ResolvePostLayer2Input {
  previousSnapshotText: string | null;
  activeOracleWindow: OracleSeed[];
  events: GeneratedEvent[];
  causalChain: CausalChainEntry[];
  roundNumber: number;
  eventIds: string[];
  isSilenceRound: boolean;
  consecutiveSilenceCount: number;
  isMythicRelease: boolean;
  includeSceneGuide: boolean;
  currentOracleSeed?: OracleSeed;
  previousHiddenState?: HiddenState;
  previousMaturity: WorldMaturity;
  unlockedPerspectives: string[];
  latestCausalNarrative: string;
  recommendExcludeCategories: OracleCategory[];
}

export interface ResolvePostLayer2Result {
  snapshot: WorldSnapshot;
  evalResult: EvaluateStateResponse;
  layer3: Layer3Response;
  recommend: RecommendCardsResponse;
}

async function generateWorldSnapshotInternal(input: {
  previousSnapshotText: string | null;
  activeOracleWindow: OracleSeed[];
  events: GeneratedEvent[];
  causalChain: CausalChainEntry[];
  roundNumber: number;
  eventIds: string[];
}): Promise<WorldSnapshot> {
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
            previousSnapshotText: input.previousSnapshotText,
            activeOracleWindow: input.activeOracleWindow,
            events: input.events,
            causalChain: input.causalChain,
            roundNumber: input.roundNumber,
          }),
        },
      ],
      (raw) => {
        const parsed = worldSnapshotOutputSchema.parse(raw);
        validateWorldSnapshotGrowth({
          text: parsed.text,
          previousText: input.previousSnapshotText,
          roundNumber: input.roundNumber,
          events: input.events,
        });
        return parsed;
      },
      2,
      { maxTokens: LLM_MAX_TOKENS.snapshot },
    );

    return {
      id: createId('ws'),
      text: result.text,
      basedOnEventIds: input.eventIds,
      round: input.roundNumber,
    };
  } catch (err) {
    console.warn('[WorldSnapshot fallback]', err);
    return buildPlaceholderWorldSnapshot(
      input.previousSnapshotText,
      input.events,
      input.roundNumber,
      input.eventIds,
    );
  }
}

async function evaluateStateInternal(input: {
  worldSnapshotText: string;
  events: GeneratedEvent[];
  previousHiddenState?: HiddenState;
  previousMaturity?: WorldMaturity;
  roundNumber: number;
}): Promise<EvaluateStateResponse> {
  const evalInput = {
    worldSnapshotText: input.worldSnapshotText,
    events: input.events,
    previousHiddenState: input.previousHiddenState,
    previousMaturity: input.previousMaturity,
    roundNumber: input.roundNumber,
  };

  const systemBase = '你是文明状态评估器。只输出 JSON，不要添加任何额外文字。';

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

    return {
      hiddenState: parseHiddenStateEval(hiddenRaw, input.previousHiddenState),
      worldMaturity: parseWorldMaturityEval(maturityRaw, input.roundNumber),
    };
  } catch (err) {
    console.warn('[EvaluateState fallback]', err);
    return buildPlaceholderEvaluateState(
      input.previousHiddenState,
      input.previousMaturity,
      input.roundNumber,
    );
  }
}

export async function resolvePostLayer2Pipeline(
  input: ResolvePostLayer2Input,
): Promise<ResolvePostLayer2Result> {
  const paddedEvents = padEventsForLayer3(input.events);

  const [snapshot, chronicle] = await Promise.all([
    generateWorldSnapshotInternal({
      previousSnapshotText: input.previousSnapshotText,
      activeOracleWindow: input.activeOracleWindow,
      events: input.events,
      causalChain: input.causalChain,
      roundNumber: input.roundNumber,
      eventIds: input.eventIds,
    }),
    generateChronicleSuffix({
      events: paddedEvents,
      roundNumber: input.roundNumber,
      isSilenceRound: input.isSilenceRound,
    }),
  ]);

  const evalPromise = evaluateStateInternal({
    worldSnapshotText: snapshot.text,
    events: input.events,
    previousHiddenState: input.previousHiddenState,
    previousMaturity: input.previousMaturity,
    roundNumber: input.roundNumber,
  });
  const recommendPromise = fetchRecommendCards({
    activeOracleWindow: input.activeOracleWindow,
    worldSnapshotText: snapshot.text,
    latestCausalNarrative: input.latestCausalNarrative,
    excludeCategories: input.recommendExcludeCategories,
  });

  // layer3 只依赖 eval；不等 recommend，与之并行以省一波墙钟
  const evalResult = await evalPromise;

  const maturityStageChanged =
    evalResult.worldMaturity.stage !== input.previousMaturity.stage;
  const villagerCount = computeVillagerCount(input.events, {
    maturityStageChanged,
  });
  const perspectives = pickPerspectivesForRound(
    input.unlockedPerspectives,
    villagerCount,
  );

  const [layer3, recommend] = await Promise.all([
    generateLayer3Narrative({
      currentOracleSeed: input.currentOracleSeed,
      events: paddedEvents,
      worldSnapshotText: snapshot.text,
      roundNumber: input.roundNumber,
      flags: {
        villagerCount,
        perspectives,
        isMythicRelease: input.isMythicRelease,
        includeSceneGuide: input.includeSceneGuide,
        isSilenceRound: input.isSilenceRound,
        consecutiveSilenceCount: input.consecutiveSilenceCount,
        maturityStageChanged,
        previousMaturityStage: input.previousMaturity.stage,
        newMaturityStage: evalResult.worldMaturity.stage,
        currentMaturityStage: evalResult.worldMaturity.stage,
        severeMisread: isSevereMisread(input.events),
      },
      pregeneratedChronicle: chronicle,
    }),
    recommendPromise,
  ]);

  return { snapshot, evalResult, layer3, recommend };
}
