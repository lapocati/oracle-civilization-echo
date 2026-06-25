/** @deprecated v8.0 — dimension deltas removed from Layer2 main loop */
import type {
  DeltaDirection,
  HiddenState,
  HiddenStateKey,
  ValueAnchor,
} from '../types.js';
import { DIMENSION_DELTA_CONFIG, VALUE_ANCHORS } from './config.js';
import { getDriftMultiplier } from './driftBands.js';

export function getDeltaStepSize(interpretationDrift: number): number {
  return DIMENSION_DELTA_CONFIG.base_step * getDriftMultiplier(interpretationDrift);
}

export function clampDimension(value: number): number {
  const [min, max] = DIMENSION_DELTA_CONFIG.dimension_range;
  return Math.max(min, Math.min(max, value));
}

export interface DeltaValidationResult {
  valid: boolean;
  sanitized: Partial<Record<HiddenStateKey, DeltaDirection>>;
  errors: string[];
}

/**
 * Ensures value_anchor is present and at most max_extra_dimensions extras.
 * Non-mentioned dimensions are forced to →.
 */
export function validateAndSanitizeDelta(
  delta: Partial<Record<HiddenStateKey, DeltaDirection>>,
  valueAnchor: ValueAnchor,
): DeltaValidationResult {
  const errors: string[] = [];
  const sanitized: Partial<Record<HiddenStateKey, DeltaDirection>> = {};

  for (const dim of VALUE_ANCHORS) {
    sanitized[dim] = '→';
  }

  const anchorDir = delta[valueAnchor];
  if (!anchorDir || anchorDir === '→') {
    errors.push(`value_anchor dimension "${valueAnchor}" must have ↑ or ↓`);
    sanitized[valueAnchor] = '↑';
  } else {
    sanitized[valueAnchor] = anchorDir;
  }

  const extras: ValueAnchor[] = [];
  for (const dim of VALUE_ANCHORS) {
    if (dim === valueAnchor) continue;
    const dir = delta[dim];
    if (dir && dir !== '→') {
      extras.push(dim);
    }
  }

  if (extras.length > DIMENSION_DELTA_CONFIG.max_extra_dimensions) {
    errors.push(
      `at most ${DIMENSION_DELTA_CONFIG.max_extra_dimensions} extra dimensions allowed`,
    );
    extras.slice(DIMENSION_DELTA_CONFIG.max_extra_dimensions).forEach((dim) => {
      sanitized[dim] = '→';
    });
  }

  for (const dim of extras.slice(0, DIMENSION_DELTA_CONFIG.max_extra_dimensions)) {
    sanitized[dim] = delta[dim]!;
  }

  return { valid: errors.length === 0, sanitized, errors };
}

export function applyLayer2Delta(
  state: HiddenState,
  delta: Partial<Record<HiddenStateKey, DeltaDirection>>,
  interpretationDrift: number,
  valueAnchor: ValueAnchor,
): HiddenState {
  const { sanitized } = validateAndSanitizeDelta(delta, valueAnchor);
  const step = getDeltaStepSize(interpretationDrift);
  const next = { ...state };

  for (const dim of VALUE_ANCHORS) {
    const dir = sanitized[dim];
    if (!dir || dir === '→') continue;
    const current = next[dim];
    next[dim] =
      dir === '↑' ? clampDimension(current + step) : clampDimension(current - step);
  }

  return next;
}
