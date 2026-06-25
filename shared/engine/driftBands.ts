/** @deprecated v8.0 — numeric drift bands replaced by InterpretationDrift enum */
import { DIMENSION_DELTA_CONFIG, DRIFT_PRESSURE_CONFIG } from './config.js';

export interface DriftBand {
  min: number;
  max: number;
  label: 'low' | 'mid' | 'high' | 'mythic';
}

export function getDriftBand(driftPressure: number): DriftBand {
  const p = Math.max(0, Math.min(100, driftPressure));
  if (p >= DRIFT_PRESSURE_CONFIG.high_threshold) {
    return { min: 0.9, max: 1.0, label: 'mythic' };
  }
  if (p >= DRIFT_PRESSURE_CONFIG.mid_threshold) {
    return { min: 0.6, max: 0.9, label: 'high' };
  }
  if (p >= DRIFT_PRESSURE_CONFIG.low_threshold) {
    return { min: 0.3, max: 0.6, label: 'mid' };
  }
  return { min: 0.0, max: 0.3, label: 'low' };
}

export function clampDriftToBand(
  drift: number,
  driftPressure: number,
): number {
  const band = getDriftBand(driftPressure);
  return Math.min(band.max, Math.max(band.min, drift));
}

export function getDriftMultiplier(interpretationDrift: number): number {
  const d = interpretationDrift;
  const { drift_modifiers } = DIMENSION_DELTA_CONFIG;
  if (d >= drift_modifiers.mythic.range[0]) {
    return drift_modifiers.mythic.multiplier;
  }
  if (d >= drift_modifiers.high.range[0]) {
    return drift_modifiers.high.multiplier;
  }
  if (d >= drift_modifiers.mid.range[0]) {
    return drift_modifiers.mid.multiplier;
  }
  return drift_modifiers.low.multiplier;
}

export function isMythicDrift(interpretationDrift: number): boolean {
  return interpretationDrift >= DIMENSION_DELTA_CONFIG.drift_modifiers.mythic.range[0];
}
