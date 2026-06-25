import type { OracleCategory, OracleSeed, SemanticOrigin } from '@shared/types';
import type { OracleTemplate } from './oracleTemplates';

const MAX_ACTIVE = 4;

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
    createdAt: Date.now(),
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
    createdAt: Date.now(),
    isActive: true,
  };
}

/** FIFO: push new seed; if >4 active, drop oldest */
export function pushOracleSeed(
  window: OracleSeed[],
  newSeed: OracleSeed,
): OracleSeed[] {
  const active = window.filter((s) => s.isActive);
  if (active.length < MAX_ACTIVE) {
    return [...window, newSeed];
  }
  const oldestIdx = window.findIndex((s) => s.isActive);
  if (oldestIdx === -1) return [...window, newSeed];
  const updated = window.map((s, i) =>
    i === oldestIdx ? { ...s, isActive: false } : s,
  );
  return [...updated, newSeed];
}

export function getActiveWindow(window: OracleSeed[]): OracleSeed[] {
  return window.filter((s) => s.isActive).slice(-MAX_ACTIVE);
}

export function excludeCategoriesFromWindow(
  window: OracleSeed[],
): OracleCategory[] {
  return [...new Set(getActiveWindow(window).map((s) => s.category))];
}
