import { describe, expect, it } from 'vitest';
import type { CausalChainEntry, OracleSeed } from '../../types';
import {
  addSeedToOracleLibrary,
  buildEventGenerationOracles,
  createEmptyOracleLibraryState,
  getCausalContextTexts,
  getLibraryWeightForPosition,
  getRecentCausalContext,
  reweightLibrary,
} from '../oracleLibrary';
import {
  CAUSAL_CONTEXT_LIMIT,
  ORACLE_LIBRARY_WEIGHT_TIER_1,
  ORACLE_LIBRARY_WEIGHT_TIER_2,
  ORACLE_SLOT_CAPACITY,
  ORACLE_SLOT_WEIGHT,
} from '../config';

function makeSeed(id: string, text = '神谕'): OracleSeed {
  return {
    id,
    oracle_text: text,
    category: '秩序观',
    intensity: 0.5,
    semantic_origin: 'preset',
    interpretation_scope: 'worldview',
    cognitive_operation: 'amplify',
    value_anchor: '秩序',
    createdAt: id.length,
    isInActiveSlot: true,
    weight: ORACLE_SLOT_WEIGHT,
  };
}

describe('getLibraryWeightForPosition', () => {
  it('assigns 0.5 for positions 1-6 from newest', () => {
    expect(getLibraryWeightForPosition(1)).toBe(ORACLE_LIBRARY_WEIGHT_TIER_1);
    expect(getLibraryWeightForPosition(6)).toBe(ORACLE_LIBRARY_WEIGHT_TIER_1);
  });

  it('assigns 0.2 from position 7 onward', () => {
    expect(getLibraryWeightForPosition(7)).toBe(ORACLE_LIBRARY_WEIGHT_TIER_2);
    expect(getLibraryWeightForPosition(12)).toBe(ORACLE_LIBRARY_WEIGHT_TIER_2);
  });
});

describe('reweightLibrary', () => {
  it('weights newest evicted at 0.5 and oldest at 0.2 when library exceeds 6', () => {
    const library = Array.from({ length: 7 }, (_, i) =>
      makeSeed(`lib-${i}`, `库${i}`),
    ).map((seed) => ({ ...seed, isInActiveSlot: false }));

    const weighted = reweightLibrary(library);
    expect(weighted[6]?.weight).toBe(ORACLE_LIBRARY_WEIGHT_TIER_1);
    expect(weighted[0]?.weight).toBe(ORACLE_LIBRARY_WEIGHT_TIER_2);
  });
});

describe('addSeedToOracleLibrary', () => {
  it('keeps at most four active slots at weight 1.0', () => {
    let state = createEmptyOracleLibraryState();
    for (let i = 1; i <= ORACLE_SLOT_CAPACITY; i += 1) {
      state = addSeedToOracleLibrary(state, makeSeed(`s${i}`));
    }

    expect(state.activeSlots).toHaveLength(ORACLE_SLOT_CAPACITY);
    expect(state.activeSlots.every((s) => s.weight === ORACLE_SLOT_WEIGHT)).toBe(
      true,
    );
    expect(state.library).toHaveLength(0);
  });

  it('evicts oldest slot seed into library with degraded weight', () => {
    let state = createEmptyOracleLibraryState();
    for (let i = 1; i <= ORACLE_SLOT_CAPACITY + 1; i += 1) {
      state = addSeedToOracleLibrary(state, makeSeed(`s${i}`, `神谕${i}`));
    }

    expect(state.activeSlots.map((s) => s.id)).toEqual(['s2', 's3', 's4', 's5']);
    expect(state.library).toHaveLength(1);
    expect(state.library[0]?.id).toBe('s1');
    expect(state.library[0]?.weight).toBe(ORACLE_LIBRARY_WEIGHT_TIER_1);
    expect(state.library[0]?.isInActiveSlot).toBe(false);
  });

  it('normalizes legacy isActive seeds', () => {
    const legacySeed: OracleSeed = {
      ...makeSeed('legacy'),
      isActive: true,
      isInActiveSlot: undefined,
    };

    const state = addSeedToOracleLibrary(createEmptyOracleLibraryState(), legacySeed);
    expect(state.activeSlots[0]?.isInActiveSlot).toBe(true);
    expect(state.activeSlots[0]?.weight).toBe(ORACLE_SLOT_WEIGHT);
  });
});

describe('buildEventGenerationOracles', () => {
  it('returns slot and library partitions for event input', () => {
    let state = createEmptyOracleLibraryState();
    for (let i = 1; i <= 5; i += 1) {
      state = addSeedToOracleLibrary(state, makeSeed(`s${i}`));
    }

    const input = buildEventGenerationOracles(state);
    expect(input.slots).toHaveLength(ORACLE_SLOT_CAPACITY);
    expect(input.library).toHaveLength(1);
  });
});

describe('causal context helpers', () => {
  const entries: CausalChainEntry[] = Array.from({ length: 12 }, (_, i) => ({
    id: `c${i}`,
    chainText: `叙述${i}`,
    relatedOracleIds: [],
    relatedEventIds: [],
    createdAtRound: i,
  }));

  it('limits causal context to CAUSAL_CONTEXT_LIMIT', () => {
    expect(CAUSAL_CONTEXT_LIMIT).toBe(10);
    expect(getRecentCausalContext(entries)).toHaveLength(10);
    expect(getRecentCausalContext(entries).map((e) => e.id)).toEqual([
      'c2',
      'c3',
      'c4',
      'c5',
      'c6',
      'c7',
      'c8',
      'c9',
      'c10',
      'c11',
    ]);
  });

  it('extracts chain texts in order', () => {
    expect(getCausalContextTexts(entries.slice(0, 2))).toEqual(['叙述0', '叙述1']);
  });
});
