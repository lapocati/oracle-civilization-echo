import type { GeneratedEvent } from '@shared/types.js';

import { chatWithRetry } from '../llm/deepseek.js';
import { LLM_MAX_TOKENS } from '../llm/tokens.js';
import {
  buildChroniclePrompt,
  buildSilenceChroniclePrompt,
} from '../prompts/layer3.js';
import { parseChronicleOutput } from '../validators/schemas.js';

export interface ChronicleSuffixResult {
  suffix: string;
  relatedEventIndex: number;
}

const SYSTEM_BASE =
  '只输出 JSON，不要添加任何额外文字。遵守叙事一致性锁。';

export async function generateChronicleSuffix(input: {
  events: [GeneratedEvent, GeneratedEvent];
  roundNumber: number;
  isSilenceRound: boolean;
}): Promise<ChronicleSuffixResult> {
  try {
    const result = await chatWithRetry(
      (retryHint) => [
        {
          role: 'system',
          content: SYSTEM_BASE + (retryHint ? `\n${retryHint}` : ''),
        },
        {
          role: 'user',
          content: input.isSilenceRound
            ? buildSilenceChroniclePrompt(input.events, input.roundNumber)
            : buildChroniclePrompt(input.events, input.roundNumber),
        },
      ],
      (raw) => parseChronicleOutput(raw, input.roundNumber),
      2,
      { maxTokens: LLM_MAX_TOKENS.chronicle },
    );
    return {
      suffix: result.suffix,
      relatedEventIndex: result.relatedEventIndex ?? 0,
    };
  } catch (err) {
    console.warn('[Chronicle fallback]', err);
    return {
      suffix: input.isSilenceRound
        ? '天空沉寂，旧谕被重新解读。'
        : '世界在神谕下悄然偏移。',
      relatedEventIndex: 0,
    };
  }
}
