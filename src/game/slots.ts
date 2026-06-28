import type { OracleCategory, OracleSeed, SemanticOrigin } from '@shared/types';
import {
  addSeedToOracleLibrary,
  createEmptyOracleLibraryState,
  type OracleLibraryState,
} from '@shared/engine';
import type { OracleTemplate } from './oracleTemplates';

export type { OracleLibraryState };
export { createEmptyOracleLibraryState };

let seedCounter = 0;

export function createSeedId(): string {
  seedCounter += 1;
  return `seed-${seedCounter}`;
}

export function resetSeedCounter(): void {
  seedCounter = 0;
}

export function buildOracleSeed(
  template: OracleTemplate,
  semanticOrigin: SemanticOrigin = 'preset',
): OracleSeed {
  return {
    id: createSeedId(),
    oracle_text: template.oracle_text,
    category: template.category,
    intensity: template.intensity,
    semantic_origin: semanticOrigin,
    interpretation_scope: template.interpretation_scope,
    cognitive_operation: template.cognitive_operation,
    value_anchor: template.value_anchor,
    polarity: template.polarity,
    createdAt: Date.now(),
    isInActiveSlot: true,
    isActive: true,
  };
}

export function buildFreeformSeed(
  text: string,
  partial: Pick<
    OracleSeed,
    | 'category'
    | 'intensity'
    | 'interpretation_scope'
    | 'cognitive_operation'
    | 'value_anchor'
    | 'polarity'
  >,
): OracleSeed {
  return {
    id: createSeedId(),
    oracle_text: text,
    category: partial.category,
    intensity: partial.intensity,
    semantic_origin: 'freeform',
    interpretation_scope: partial.interpretation_scope,
    cognitive_operation: partial.cognitive_operation,
    value_anchor: partial.value_anchor,
    polarity: partial.polarity,
    createdAt: Date.now(),
    isInActiveSlot: true,
    isActive: true,
  };
}

export function pushOracleSeed(
  state: OracleLibraryState,
  newSeed: OracleSeed,
): OracleLibraryState {
  return addSeedToOracleLibrary(state, {
    ...newSeed,
    isInActiveSlot: true,
    isActive: true,
  });
}

export function getActiveWindow(state: OracleLibraryState): OracleSeed[] {
  return state.activeSlots;
}

export function getOracleLibrary(state: OracleLibraryState): OracleSeed[] {
  return state.library;
}

export function excludeCategoriesFromWindow(
  state: OracleLibraryState,
): OracleCategory[] {
  return [...new Set(state.activeSlots.map((s) => s.category))];
}
