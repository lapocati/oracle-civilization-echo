import type { CognitiveOperation, OracleSeed, ValueAnchor } from '../types.js';
import {
  DRIFT_PRESSURE_CONFIG,
  NATURAL_OPPOSING_PAIRS,
  OPPOSING_OPERATIONS,
} from './config.js';

function areOpposingOperations(
  a: CognitiveOperation,
  b: CognitiveOperation,
): boolean {
  return OPPOSING_OPERATIONS.some(
    ([x, y]) => (x === a && y === b) || (x === b && y === a),
  );
}

function areNaturalOpposites(a: ValueAnchor, b: ValueAnchor): boolean {
  return NATURAL_OPPOSING_PAIRS.some(
    ([x, y]) => (x === a && y === b) || (x === b && y === a),
  );
}

/** Pair tension score 0–0.4 (max single rule, no stacking) */
export function pairTension(a: OracleSeed, b: OracleSeed): number {
  if (
    a.value_anchor === b.value_anchor &&
    areOpposingOperations(a.cognitive_operation, b.cognitive_operation)
  ) {
    return 0.4;
  }
  if (
    a.value_anchor !== b.value_anchor &&
    areNaturalOpposites(a.value_anchor, b.value_anchor)
  ) {
    return 0.3;
  }
  if (
    a.category === b.category &&
    a.interpretation_scope !== b.interpretation_scope
  ) {
    return 0.2;
  }
  if (a.value_anchor !== b.value_anchor) {
    return 0.1;
  }
  return 0;
}

/**
 * Maps average pair tension to drift_pressure increment 10–20.
 * Returns 0 when window has fewer than 2 seeds.
 */
export function computeWindowTension(window: OracleSeed[]): number {
  const n = window.length;
  if (n < 2) return 0;

  const tensions: number[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      tensions.push(pairTension(window[i], window[j]));
    }
  }

  const avg = tensions.reduce((sum, t) => sum + t, 0) / tensions.length;
  const { internal_contradiction_min } = DRIFT_PRESSURE_CONFIG.per_cycle;
  return internal_contradiction_min + Math.round(avg * 10);
}
