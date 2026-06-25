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
    displayText: '死亡应该被遗忘',
    category: '生死观',
    source: 'template',
    ...overrides,
  });

  it('detects category collision', () => {
    const cards = [
      base({ id: '1', category: '生死观' }),
      base({ id: '2', category: '生死观', displayText: '生命高于一切荣耀' }),
      base({ id: '3', category: '秩序观', displayText: '法律高于人情' }),
    ];
    expect(hasDistinctCategories(cards)).toBe(false);
    expect(isValidCandidateSet(cards)).toBe(false);
  });

  it('detects text collision', () => {
    const cards = [
      base({ id: '1' }),
      base({ id: '2', category: '秩序观' }),
      base({ id: '3', category: '真理观', displayText: '死亡应该被遗忘' }),
    ];
    expect(hasDistinctTexts(cards)).toBe(false);
    expect(isValidCandidateSet(cards)).toBe(false);
  });

  it('accepts valid triple', () => {
    const cards = [
      base({ id: '1' }),
      base({ id: '2', category: '秩序观', displayText: '法律高于人情' }),
      base({ id: '3', category: '真理观', displayText: '知识属于所有人' }),
    ];
    expect(isValidCandidateSet(cards)).toBe(true);
  });
});
