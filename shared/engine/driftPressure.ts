/** @deprecated v8.0 — drift pressure removed from main loop; retained for migration only */
import type { HiddenState, OracleSeed, ValueAnchor } from '../types.js';
import { DRIFT_PRESSURE_CONFIG, VALUE_ANCHORS } from './config.js';
import { isMythicDrift } from './driftBands.js';
import { computeWindowTension } from './windowTension.js';

export interface DriftPressureInput {
  hiddenState: HiddenState;
  activeWindow: OracleSeed[];
  currentSeed: OracleSeed;
  isSilence: boolean;
  /** Consecutive rounds with same value_anchor as previous */
  sameAnchorStreak: number;
  /** Prior consecutive rounds with exact same oracle_text (excluding current) */
  repeatedTextStreak: number;
}

export interface DriftPressureResult {
  pressure: number;
  increments: Record<string, number>;
  isMythicRelease: boolean;
}

function clampPressure(value: number): number {
  const [min, max] = DRIFT_PRESSURE_CONFIG.pressure_range;
  return Math.max(min, Math.min(max, value));
}

function hasExtremeDimension(state: HiddenState): boolean {
  const { extreme_dimension_high, extreme_dimension_low } =
    DRIFT_PRESSURE_CONFIG.per_cycle;
  return VALUE_ANCHORS.some(
    (dim) =>
      state[dim] > extreme_dimension_high || state[dim] < extreme_dimension_low,
  );
}

export function accumulateDriftPressure(
  input: DriftPressureInput,
): DriftPressureResult {
  const {
    hiddenState,
    activeWindow,
    currentSeed,
    isSilence,
    sameAnchorStreak,
    repeatedTextStreak,
  } = input;
  const cfg = DRIFT_PRESSURE_CONFIG.per_cycle;
  const increments: Record<string, number> = {};

  let pressure = hiddenState.drift_pressure;

  const tension = computeWindowTension(activeWindow);
  if (tension > 0) {
    increments.window_tension = tension;
    pressure += tension;
  }

  if (sameAnchorStreak >= 1) {
    const streakBonus = sameAnchorStreak * cfg.same_value_anchor_streak;
    increments.same_anchor_streak = streakBonus;
    pressure += streakBonus;
  }

  const textThreshold = cfg.repeated_oracle_text_threshold - 1;
  if (repeatedTextStreak >= textThreshold) {
    increments.repeated_oracle_text = cfg.repeated_oracle_text_bonus;
    pressure += cfg.repeated_oracle_text_bonus;
  }

  if (hasExtremeDimension(hiddenState)) {
    increments.extreme_hidden_state = cfg.extreme_hidden_state;
    pressure += cfg.extreme_hidden_state;
  }

  if (currentSeed.intensity > cfg.high_intensity_threshold) {
    increments.high_intensity = cfg.high_intensity_input;
    pressure += cfg.high_intensity_input;
  }

  if (isSilence) {
    increments.silence = cfg.silence_round;
    pressure += cfg.silence_round;
  }

  increments.natural_decay = cfg.natural_decay;
  pressure += cfg.natural_decay;

  pressure = clampPressure(pressure);

  const isMythicRelease = pressure >= DRIFT_PRESSURE_CONFIG.high_threshold;

  return { pressure, increments, isMythicRelease };
}

export function applyMythicRelease(
  state: HiddenState,
  interpretationDrift: number,
  isMythicReleaseFlag: boolean,
): HiddenState {
  if (isMythicReleaseFlag || isMythicDrift(interpretationDrift)) {
    return { ...state, drift_pressure: 0 };
  }
  return state;
}

export function countSameAnchorStreak(
  history: OracleSeed[],
  currentAnchor: ValueAnchor,
): number {
  let streak = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].value_anchor === currentAnchor) {
      streak += 1;
    } else {
      break;
    }
  }
  return Math.max(0, streak - 1);
}

/** Count prior consecutive seeds with the same oracle_text (history includes current). */
export function countRepeatedOracleTextStreak(
  history: OracleSeed[],
  currentText: string,
): number {
  let streak = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].oracle_text === currentText) {
      streak += 1;
    } else {
      break;
    }
  }
  return Math.max(0, streak - 1);
}
