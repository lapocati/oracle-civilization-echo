import { Router } from 'express';

import type {

  GeneratedEvent,

  HiddenState,

  Layer2Response,

  Layer3Response,

  OracleSeed,

  TriggerReason,

  VillagerSpeech,

} from '@shared/types.js';

import { pickRandomFallback } from '@shared/oracleFallbacks.js';

import { chatWithRetry } from '../llm/deepseek.js';

import { buildLayer2Prompt, buildLayer2SilencePrompt } from '../prompts/layer2.js';

import {

  buildChroniclePrompt,

  buildOracleSpeechPrompt,

  buildSilenceChroniclePrompt,

  buildSilenceEventVillagerPrompt,

  buildSilenceOracleSpeechPrompt,

  buildSilenceStatusVillagerPrompt,

  buildTraitPrompt,

  buildVillagerPrompt,

  buildMythicEchoVillagerPrompt,

} from '../prompts/layer3.js';

import {

  buildPlaceholderLayer2,

  buildPlaceholderLayer2Silence,

  buildPlaceholderLayer3,

  buildPlaceholderLayer3Silence,

  chronicleOutputSchema,

  formatChronicleText,

  generateEventRequestSchema,

  generateNarrativeRequestSchema,

  getDominantDimensions,

  mythicEchoVillagerRequestSchema,

  oracleSpeechOutputSchema,

  parseChronicleOutput,

  parseLayer2Output,

  sanitizeTraits,

  silenceStatusVillagersRequestSchema,

  traitOutputSchema,

  villagerOutputSchema,

} from '../validators/schemas.js';

import {

  validateLayer2MemoryTrees,

  validateOracleSpeech,

  validateVillagerOutput,

} from '../validators/narrativeValidation.js';

import { asyncHandler, createId } from '../middleware/errorHandler.js';



const router = Router();



router.post(

  '/generate-event',

  asyncHandler(async (req, res) => {

    const body = generateEventRequestSchema.parse(req.body);

    const hiddenState = body.hiddenState as unknown as HiddenState;

    const activeOracleWindow = body.activeOracleWindow as OracleSeed[];

    const isSilenceRound = body.isSilenceRound === true;

    const currentOracleSeed = body.currentOracleSeed as OracleSeed | undefined;



    let data: Layer2Response;

    try {

      const prompt = isSilenceRound

        ? buildLayer2SilencePrompt(hiddenState, activeOracleWindow)

        : buildLayer2Prompt(

            hiddenState,

            activeOracleWindow,

            currentOracleSeed!,

          );



      data = await chatWithRetry(

        (retryHint) => [

          {

            role: 'system',

            content:

              '你是文明事件生成器。只输出 JSON，不要添加任何额外文字。' +

              (retryHint ? `\n${retryHint}` : ''),

          },

          { role: 'user', content: prompt },

        ],

        (raw) => {

          const parsed = parseLayer2Output(raw, hiddenState.drift_pressure);

          validateLayer2MemoryTrees(parsed.events);

          return parsed;

        },

      );

      if (data.isMythicRelease) {

        data.events[0].isMythicEvent = true;

        data.events[1].isMythicEvent = true;

      }

    } catch (err) {

      console.warn('[Layer2 fallback]', err);

      data = isSilenceRound

        ? buildPlaceholderLayer2Silence(

            activeOracleWindow,

            hiddenState.drift_pressure,

          )

        : buildPlaceholderLayer2(activeOracleWindow, currentOracleSeed!);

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

  '/generate-narrative',

  asyncHandler(async (req, res) => {

    const body = generateNarrativeRequestSchema.parse(req.body);

    const currentOracleSeed = body.currentOracleSeed as OracleSeed | undefined;

    const events = body.events as [GeneratedEvent, GeneratedEvent];

    const hiddenState = body.hiddenState as unknown as HiddenState;

    const { roundNumber, flags } = body;

    const {

      villagerCount,

      perspectives,

      isMythicRelease,

      includeSceneGuide,

      isSilenceRound,

      consecutiveSilenceCount = 0,

      stageChanged = false,

      previousStage,

      newStage,

      titleRationale,

    } = flags;



    const stageSpeechOptions = {

      stageChanged,

      previousStage,

      newStage,

      titleRationale,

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



    const [villagerResult, chronicleResult, oracleResult, traitResult] =

      await Promise.all([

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

                    ? buildSilenceEventVillagerPrompt(events, perspectives)

                    : buildVillagerPrompt(

                        currentOracleSeed!,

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

            ),

          () => ({

            speeches: (isSilenceRound ? silenceFallback() : buildPlaceholderLayer3(roundNumber, perspectives))

              .villagerSpeeches.map((s) => ({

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

                        consecutiveSilenceCount,

                        stageSpeechOptions,

                      )

                    : buildOracleSpeechPrompt(

                        currentOracleSeed!,

                        events,

                        {

                          isMythicRelease,

                          includeSceneGuide,

                          ...stageSpeechOptions,

                        },

                      ),

                },

              ],

              (raw) => {

                const parsed = oracleSpeechOutputSchema.parse(raw);

                validateOracleSpeech(parsed.speech);

                return parsed;

              },

            ),

          () => ({

            speech: isSilenceRound

              ? silenceFallback().oracleSpeech

              : pickRandomFallback(),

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

                { role: 'user', content: buildTraitPrompt(hiddenState) },

              ],

              (raw) => traitOutputSchema.parse(raw),

            ),

          () => ({

            traitDescriptions: (isSilenceRound

              ? silenceFallback()

              : buildPlaceholderLayer3(roundNumber, perspectives)

            ).traitDescriptions,

          }),

        ),

      ]);



    const allSpeeches = [...villagerResult.speeches];



    const now = Date.now();

    const eventIndex = chronicleResult.relatedEventIndex ?? 0;

    const dominant = getDominantDimensions(
      hiddenState as unknown as Record<string, number>,
    );



    const data: Layer3Response = {

      villagerSpeeches: allSpeeches.map((s, i) => ({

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

      traitDescriptions: sanitizeTraits(

        traitResult.traitDescriptions,

        dominant,

      ),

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

            content: buildMythicEchoVillagerPrompt(events, perspective),

          },

        ],

        (raw) => {

          const parsed = villagerOutputSchema.parse(raw);

          validateVillagerOutput(parsed.speeches);

          return parsed;

        },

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

