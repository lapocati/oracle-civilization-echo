import { describe, expect, it } from 'vitest';
import {
  buildInitialCandidates,
  hasDistinctCategories,
  hasDistinctTexts,
  isValidCandidateSet,
  type CandidateCard,
} from '../candidates';

describe('buildInitialCandidates', () => {
  it('returns 3 cards with distinct categories and texts', () => {
    for (let i = 0; i < 20; i++) {
      const cards = buildInitialCandidates();
      expect(isValidCandidateSet(cards)).toBe(true);
    }
  });
});

describe('candidate dedup helpers', () => {
  const base = (overrides: Partial<CandidateCard>): CandidateCard => ({
    id: 'a',
    displayText: '耕种是美德',
    category: '幸福观',
    source: 'template',
    ...overrides,
  });

  it('detects category collision', () => {
    const cards = [
      base({ id: '1', category: '幸福观' }),
      base({ id: '2', category: '幸福观', displayText: '勤劳为本' }),
      base({ id: '3', category: '秩序观', displayText: '修路通衢' }),
    ];
    expect(hasDistinctCategories(cards)).toBe(false);
    expect(isValidCandidateSet(cards)).toBe(false);
  });

  it('detects text collision', () => {
    const cards = [
      base({ id: '1' }),
      base({ id: '2', category: '秩序观', displayText: '引流灌溉' }),
      base({ id: '3', category: '真理观', displayText: '耕种是美德' }),
    ];
    expect(hasDistinctTexts(cards)).toBe(false);
    expect(isValidCandidateSet(cards)).toBe(false);
  });

  it('accepts valid triple', () => {
    const cards = [
      base({ id: '1' }),
      base({ id: '2', category: '秩序观', displayText: '修路通衢' }),
      base({ id: '3', category: '真理观', displayText: '传授技艺' }),
    ];
    expect(isValidCandidateSet(cards)).toBe(true);
  });
});
