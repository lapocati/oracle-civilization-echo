import type { OracleCategory, OracleSeed, RecommendCardsResponse } from '@shared/types.js';

import { chatWithRetry } from '../llm/deepseek.js';
import { LLM_MAX_TOKENS } from '../llm/tokens.js';
import { buildRecommendCard2Prompt } from '../prompts/recommendCard2.js';
import { buildRecommendCard3Prompt } from '../prompts/recommendCard3.js';
import {
  inferCategoryFromText,
  recommendCard2Schema,
  recommendCard3Schema,
} from '../validators/schemas.js';

function ensureDistinctCategories(
  card2Category: OracleCategory,
  card3Category: OracleCategory,
  excludeCategories: OracleCategory[],
): { card2: OracleCategory; card3: OracleCategory } {
  const used = new Set([...excludeCategories, card2Category]);
  if (!used.has(card3Category)) {
    return { card2: card2Category, card3: card3Category };
  }
  const allCategories: OracleCategory[] = [
    '生死观',
    '秩序观',
    '真理观',
    '幸福观',
    '权力观',
    '时间观',
    '美与超越',
    '苦难观',
  ];
  const fallback = allCategories.find((c) => !used.has(c)) ?? '苦难观';
  return { card2: card2Category, card3: fallback };
}

export async function fetchRecommendCards(input: {
  activeOracleWindow: OracleSeed[];
  worldSnapshotText?: string;
  latestCausalNarrative?: string;
  latestEventSummary?: string;
  traitDescriptions?: string[];
  excludeCategories: OracleCategory[];
}): Promise<RecommendCardsResponse> {
  const [card2Raw, card3Raw] = await Promise.all([
    chatWithRetry(
      (retryHint) => [
        {
          role: 'system',
          content:
            '你是神谕推荐系统。只输出 JSON。' +
            (retryHint ? `\n${retryHint}` : ''),
        },
        {
          role: 'user',
          content: buildRecommendCard2Prompt(input.activeOracleWindow),
        },
      ],
      (raw) => recommendCard2Schema.parse(raw),
      2,
      { maxTokens: LLM_MAX_TOKENS.recommend },
    ),
    chatWithRetry(
      (retryHint) => [
        {
          role: 'system',
          content:
            '你是神谕推荐系统。只输出 JSON。' +
            (retryHint ? `\n${retryHint}` : ''),
        },
        {
          role: 'user',
          content: buildRecommendCard3Prompt(
            input.worldSnapshotText ??
              input.traitDescriptions?.join(' / ') ??
              '',
            input.latestCausalNarrative ?? input.latestEventSummary ?? '',
          ),
        },
      ],
      (raw) => recommendCard3Schema.parse(raw),
      2,
      { maxTokens: LLM_MAX_TOKENS.recommend },
    ),
  ]);

  let card2Category =
    card2Raw.category ?? inferCategoryFromText(card2Raw.recommended_oracle);
  let card3Category =
    card3Raw.category ?? inferCategoryFromText(card3Raw.recommended_oracle);

  const adjusted = ensureDistinctCategories(
    card2Category,
    card3Category,
    input.excludeCategories,
  );
  card2Category = adjusted.card2;
  card3Category = adjusted.card3;

  return {
    card2: { ...card2Raw, category: card2Category },
    card3: { ...card3Raw, category: card3Category },
  };
}
