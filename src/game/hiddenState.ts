import type {
  HiddenState,
  HiddenStateKey,
  Layer2Response,
  OracleSeed,
  ValueAnchor,
} from '@shared/types';
import {
  applyLayer2Delta,
  applyMythicRelease,
  accumulateDriftPressure,
  countRepeatedOracleTextStreak,
  countSameAnchorStreak,
  DRIFT_PRESSURE_CONFIG,
  INITIAL_DIMENSION_MAX,
  INITIAL_DIMENSION_MIN,
  VALUE_ANCHORS,
} from '@shared/engine';

export function createInitialHiddenState(): HiddenState {
  const state = {} as HiddenState;
  for (const dim of VALUE_ANCHORS) {
    state[dim] =
      INITIAL_DIMENSION_MIN +
      Math.floor(
        Math.random() * (INITIAL_DIMENSION_MAX - INITIAL_DIMENSION_MIN + 1),
      );
  }
  state.drift_pressure = DRIFT_PRESSURE_CONFIG.initial_pressure;
  return state;
}

export function isBalancedSeedlingState(state: HiddenState): boolean {
  return VALUE_ANCHORS.every(
    (dim) => state[dim] >= INITIAL_DIMENSION_MIN && state[dim] <= INITIAL_DIMENSION_MAX,
  );
}

export interface PreRoundPressureInput {
  hiddenState: HiddenState;
  activeWindow: OracleSeed[];
  currentSeed: OracleSeed;
  fullHistory: OracleSeed[];
  isSilence: boolean;
}

export function computePreRoundPressure(input: PreRoundPressureInput) {
  const streak = countSameAnchorStreak(
    input.fullHistory,
    input.currentSeed.value_anchor,
  );
  const repeatedTextStreak = input.isSilence
    ? 0
    : countRepeatedOracleTextStreak(
        input.fullHistory,
        input.currentSeed.oracle_text,
      );
  return accumulateDriftPressure({
    hiddenState: input.hiddenState,
    activeWindow: input.activeWindow,
    currentSeed: input.currentSeed,
    isSilence: input.isSilence,
    sameAnchorStreak: streak,
    repeatedTextStreak,
  });
}

export interface ProcessLayer2Input {
  hiddenState: HiddenState;
  layer2: Layer2Response;
  valueAnchor: ValueAnchor;
  preRoundPressure: number;
}

export function processLayer2Result(input: ProcessLayer2Input): HiddenState {
  const { hiddenState, layer2, valueAnchor, preRoundPressure } = input;
  const withPressure: HiddenState = {
    ...hiddenState,
    drift_pressure: preRoundPressure,
  };

  const delta = layer2.delta as Partial<Record<HiddenStateKey, '↑' | '↓' | '→'>>;
  const drift = layer2.interpretation_drift ?? 0.35;
  const afterDelta = applyLayer2Delta(
    withPressure,
    delta,
    drift,
    valueAnchor,
  );

  return applyMythicRelease(
    afterDelta,
    drift,
    layer2.isMythicRelease ?? false,
  );
}
