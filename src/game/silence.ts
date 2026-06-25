import type { HiddenState, OracleSeed } from '@shared/types';
import {
  DRIFT_PRESSURE_CONFIG,
  VALUE_ANCHORS,
  computeWindowTension,
} from '@shared/engine';

function clampPressure(value: number): number {
  const [min, max] = DRIFT_PRESSURE_CONFIG.pressure_range;
  return Math.max(min, Math.min(max, value));
}

/** 沉默轮 STEP3：drift_pressure += 5，含窗口张力/极端维度/自然衰减，不依赖新 seed */
export function applySilencePressure(
  hiddenState: HiddenState,
  activeWindow: OracleSeed[],
): HiddenState {
  const cfg = DRIFT_PRESSURE_CONFIG.per_cycle;
  let pressure = hiddenState.drift_pressure;

  pressure += computeWindowTension(activeWindow);

  const hasExtreme = VALUE_ANCHORS.some(
    (dim) =>
      hiddenState[dim] > cfg.extreme_dimension_high ||
      hiddenState[dim] < cfg.extreme_dimension_low,
  );
  if (hasExtreme) {
    pressure += cfg.extreme_hidden_state;
  }

  pressure += cfg.silence_round;
  pressure += cfg.natural_decay;

  return { ...hiddenState, drift_pressure: clampPressure(pressure) };
}

export function nextConsecutiveSilenceCount(
  current: number,
  isSilence: boolean,
): number {
  return isSilence ? current + 1 : 0;
}
