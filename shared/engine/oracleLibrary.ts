import type { CausalChainEntry, OracleSeed, OracleWeight } from '../types.js';
import {
  CAUSAL_CONTEXT_LIMIT,
  ORACLE_LIBRARY_WEIGHT_TIER_1,
  ORACLE_LIBRARY_WEIGHT_TIER_1_END,
  ORACLE_LIBRARY_WEIGHT_TIER_2,
  ORACLE_SLOT_CAPACITY,
  ORACLE_SLOT_WEIGHT,
} from './config.js';
import { withOraclePolarity } from './oraclePolarity.js';

export interface OracleLibraryState {
  activeSlots: OracleSeed[];
  library: OracleSeed[];
}

export function normalizeOracleSeed(seed: OracleSeed): OracleSeed {
  const inSlot = seed.isInActiveSlot ?? seed.isActive ?? false;
  return withOraclePolarity({
    ...seed,
    isInActiveSlot: inSlot,
    weight: inSlot ? ORACLE_SLOT_WEIGHT : (seed.weight ?? ORACLE_LIBRARY_WEIGHT_TIER_1),
  });
}

export function getLibraryWeightForPosition(positionFromNewest: number): OracleWeight {
  if (positionFromNewest <= ORACLE_LIBRARY_WEIGHT_TIER_1_END) {
    return ORACLE_LIBRARY_WEIGHT_TIER_1;
  }
  return ORACLE_LIBRARY_WEIGHT_TIER_2;
}

/** Recompute library weights: position 1 = most recently evicted. */
export function reweightLibrary(library: OracleSeed[]): OracleSeed[] {
  const size = library.length;
  return library.map((seed, index) => {
    const positionFromNewest = size - index;
    return normalizeOracleSeed({
      ...seed,
      isInActiveSlot: false,
      weight: getLibraryWeightForPosition(positionFromNewest),
    });
  });
}

export function createEmptyOracleLibraryState(): OracleLibraryState {
  return { activeSlots: [], library: [] };
}

/**
 * Insert a new seed into active slots (capacity 4).
 * Oldest slot seed is evicted into the library with degraded weight.
 */
export function addSeedToOracleLibrary(
  state: OracleLibraryState,
  incoming: OracleSeed,
): OracleLibraryState {
  const newSeed = normalizeOracleSeed({
    ...incoming,
    isInActiveSlot: true,
    weight: ORACLE_SLOT_WEIGHT,
  });

  let activeSlots = [...state.activeSlots, newSeed];
  let library = [...state.library];

  while (activeSlots.length > ORACLE_SLOT_CAPACITY) {
    const [evicted, ...remaining] = activeSlots;
    activeSlots = remaining;
    library = reweightLibrary([
      ...library,
      { ...evicted, isInActiveSlot: false },
    ]);
  }

  return {
    activeSlots: activeSlots.map((seed) =>
      normalizeOracleSeed({ ...seed, isInActiveSlot: true, weight: ORACLE_SLOT_WEIGHT }),
    ),
    library,
  };
}

export function getRecentCausalContext(
  entries: CausalChainEntry[],
  limit = CAUSAL_CONTEXT_LIMIT,
): CausalChainEntry[] {
  return entries.slice(-limit);
}

export function getCausalContextTexts(
  entries: CausalChainEntry[],
  limit = CAUSAL_CONTEXT_LIMIT,
): string[] {
  return getRecentCausalContext(entries, limit).map((entry) => entry.chainText);
}

export function buildEventGenerationOracles(state: OracleLibraryState): {
  slots: OracleSeed[];
  library: OracleSeed[];
} {
  return {
    slots: state.activeSlots.map((seed) =>
      normalizeOracleSeed({ ...seed, isInActiveSlot: true, weight: ORACLE_SLOT_WEIGHT }),
    ),
    library: state.library.map((seed) =>
      normalizeOracleSeed({ ...seed, isInActiveSlot: false }),
    ),
  };
}
