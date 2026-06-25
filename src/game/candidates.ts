import type { OracleCategory, RecommendCardsResponse } from '@shared/types';
import { pickRandomTemplate } from './oracleTemplates';
import { recommendCards } from './cycleApi';

export type CandidateCardSource = 'template' | 'recommend2' | 'recommend3';

export interface CandidateCard {
  id: string;
  displayText: string;
  category: OracleCategory;
  source: CandidateCardSource;
  templateId?: string;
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
  traitDescriptions: string[];
  latestEventSummary: string;
}): Promise<CandidateCard[]> {
  const card1 = pickRandomTemplate();
  const exclude: OracleCategory[] = [card1.category];

  let card2Data: RecommendCardsResponse['card2'];
  let card3Data: RecommendCardsResponse['card3'];

  try {
    const rec = await recommendCards({
      activeOracleWindow: input.activeWindow.filter((s) => s.isActive),
      traitDescriptions: input.traitDescriptions,
      latestEventSummary: input.latestEventSummary,
      excludeCategories: exclude,
    });
    card2Data = rec.card2;
    card3Data = rec.card3;
  } catch {
    const t2 = pickRandomTemplate(exclude);
    exclude.push(t2.category);
    const t3 = pickRandomTemplate(exclude);
    card2Data = {
      recommended_oracle: t2.oracle_text,
      seed_oracle_id: t2.id,
      relation: 'deepen',
      rationale: '',
      category: t2.category,
    };
    card3Data = {
      recommended_oracle: t3.oracle_text,
      responds_to: input.latestEventSummary.slice(0, 20),
      stance: 'counterbalance',
      rationale: '',
      category: t3.category,
    };
  }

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

export function isSilenceChoice(choice: string): boolean {
  return choice === 'silence';
}
