import { Router } from 'express';
import type { OracleSeed, SemanticOrigin } from '@shared/types.js';
import { chatWithRetry } from '../llm/deepseek.js';
import { LLM_MAX_TOKENS } from '../llm/tokens.js';
import { buildLayer1Prompt } from '../prompts/layer1.js';
import { parseLayer1Output, normalizeRequestSchema } from '../validators/schemas.js';
import { asyncHandler, createId } from '../middleware/errorHandler.js';
import { isLeakedOracleText } from '@shared/engine/oracleInput.js';

const router = Router();

router.post(
  '/normalize',
  asyncHandler(async (req, res) => {
    const { playerInput, semanticOrigin } = normalizeRequestSchema.parse(req.body);

    const result = await chatWithRetry(
      (retryHint) => [
        {
          role: 'system',
          content:
            '你是神谕解释器。只输出 JSON，不要添加任何额外文字。' +
            (retryHint ? `\n${retryHint}` : ''),
        },
        { role: 'user', content: buildLayer1Prompt(playerInput) },
      ],
      (raw) => {
        const obj = raw as Record<string, unknown>;
        if (obj.error === 'invalid_input') {
          throw new Error('invalid_input');
        }
        const parsed = parseLayer1Output(raw);
        if (isLeakedOracleText(parsed.oracle_text)) {
          throw new Error('invalid_oracle_text');
        }
        return parsed;
      },
      2,
      { maxTokens: LLM_MAX_TOKENS.oracle },
    );

    const origin: SemanticOrigin =
      semanticOrigin ?? result.semantic_origin;

    const seed: OracleSeed = {
      id: createId('seed'),
      oracle_text: result.oracle_text,
      category: result.category,
      intensity: result.intensity,
      semantic_origin: origin,
      interpretation_scope: result.interpretation_scope,
      cognitive_operation: result.cognitive_operation,
      value_anchor: result.value_anchor,
      polarity: result.polarity,
      createdAt: Date.now(),
      isActive: true,
    };

    res.json({ ok: true, data: seed });
  }),
);

export default router;
