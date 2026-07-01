import type { OracleCategory, RecommendCardsResponse } from '@shared/types';
import {
  ORACLE_TEMPLATES,
  pickRandomTemplate,
  type OracleTemplate,
} from './oracleTemplates';
import { recommendCards } from './cycleApi';

export type CandidateCardSource = 'template' | 'recommend2' | 'recommend3';

export interface CandidateCard {
  id: string;
  displayText: string;
  category: OracleCategory;
  source: CandidateCardSource;
  templateId?: string;
}

const TEMPLATE_TEXTS = new Set(ORACLE_TEMPLATES.map((t) => t.oracle_text));

export function hasDistinctCategories(cards: CandidateCard[]): boolean {
  const cats = cards.map((c) => c.category);
  return new Set(cats).size === cats.length;
}

export function hasDistinctTexts(cards: CandidateCard[]): boolean {
  const texts = cards.map((c) => c.displayText.trim());
  return new Set(texts).size === texts.length;
}

export function isValidCandidateSet(cards: CandidateCard[]): boolean {
  return (
    cards.length === 3 &&
    hasDistinctCategories(cards) &&
    hasDistinctTexts(cards)
  );
}

function buildTemplateFallback(
  excludeCategories: OracleCategory[],
  excludeTexts: string[],
): { card2: RecommendCardsResponse['card2']; card3: RecommendCardsResponse['card3'] } {
  const usedTexts = new Set(excludeTexts);
  const usedCats = [...excludeCategories];

  const pickFallback = (): OracleTemplate => {
    const pool = ORACLE_TEMPLATES.filter(
      (t) =>
        !usedCats.includes(t.category) && !usedTexts.has(t.oracle_text),
    );
    if (pool.length === 0) {
      throw new Error('No fallback template available');
    }
    const t = pool[Math.floor(Math.random() * pool.length)]!;
    usedCats.push(t.category);
    usedTexts.add(t.oracle_text);
    return t;
  };

  const t2 = pickFallback();
  const t3 = pickFallback();

  return {
    card2: {
      recommended_oracle: t2.oracle_text,
      seed_oracle_id: t2.id,
      relation: 'deepen',
      rationale: '',
      category: t2.category,
    },
    card3: {
      recommended_oracle: t3.oracle_text,
      responds_to: '',
      stance: 'counterbalance',
      rationale: '',
      category: t3.category,
    },
  };
}

function toCandidateCards(
  card1: OracleTemplate,
  card2Data: RecommendCardsResponse['card2'],
  card3Data: RecommendCardsResponse['card3'],
): CandidateCard[] {
  return [
    {
      id: `tpl-${card1.id}`,
      displayText: card1.oracle_text,
      category: card1.category,
      source: 'template',
      templateId: card1.id,
    },
    {
      id: `rec2-${card2Data.seed_oracle_id}`,
      displayText: card2Data.recommended_oracle,
      category: card2Data.category,
      source: 'recommend2',
    },
    {
      id: `rec3-${Date.now()}`,
      displayText: card3Data.recommended_oracle,
      category: card3Data.category,
      source: 'recommend3',
    },
  ];
}

function normalizeRecommendData(
  card2Data: RecommendCardsResponse['card2'],
  card3Data: RecommendCardsResponse['card3'],
  card1: OracleTemplate,
): RecommendCardsResponse | null {
  const texts = new Set([
    card1.oracle_text,
    card2Data.recommended_oracle.trim(),
    card3Data.recommended_oracle.trim(),
  ]);
  const cats = new Set([
    card1.category,
    card2Data.category,
    card3Data.category,
  ]);

  if (texts.size < 3 || cats.size < 3) return null;

  for (const text of [card2Data.recommended_oracle, card3Data.recommended_oracle]) {
    if (TEMPLATE_TEXTS.has(text.trim()) && text.trim() !== card1.oracle_text) {
      return null;
    }
  }

  return { card2: card2Data, card3: card3Data };
}

export function buildInitialCandidates(): CandidateCard[] {
  const used = new Set<OracleCategory>();
  const cards: CandidateCard[] = [];
  while (cards.length < 3) {
    const t = pickRandomTemplate([...used]);
    used.add(t.category);
    cards.push({
      id: `tpl-${t.id}`,
      displayText: t.oracle_text,
      category: t.category,
      source: 'template',
      templateId: t.id,
    });
  }
  return cards;
}

export async function buildNextCandidates(input: {
  activeWindow: import('@shared/types').OracleSeed[];
  worldSnapshotText: string;
  latestCausalNarrative: string;
  prefetchedRecommend?: RecommendCardsResponse;
  card1?: OracleTemplate;
}): Promise<CandidateCard[]> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const card1 = input.card1 ?? pickRandomTemplate();
    const exclude: OracleCategory[] = [card1.category];

    let card2Data: RecommendCardsResponse['card2'];
    let card3Data: RecommendCardsResponse['card3'];

    try {
      let rec: RecommendCardsResponse;
      if (input.prefetchedRecommend && attempt === 0 && input.card1) {
        rec = input.prefetchedRecommend;
      } else {
        rec = await recommendCards({
          activeOracleWindow: input.activeWindow,
          worldSnapshotText: input.worldSnapshotText,
          latestCausalNarrative: input.latestCausalNarrative,
          excludeCategories: exclude,
        });
      }
      const normalized = normalizeRecommendData(rec.card2, rec.card3, card1);
      if (!normalized) continue;
      card2Data = normalized.card2;
      card3Data = normalized.card3;
    } catch {
      try {
        const fb = buildTemplateFallback(exclude, [card1.oracle_text]);
        card2Data = fb.card2;
        card3Data = fb.card3;
      } catch {
        continue;
      }
    }

    const cards = toCandidateCards(card1, card2Data, card3Data);
    if (isValidCandidateSet(cards)) return cards;
  }

  return buildInitialCandidates();
}

export function isSilenceChoice(choice: string): boolean {
  return choice === 'silence';
}
