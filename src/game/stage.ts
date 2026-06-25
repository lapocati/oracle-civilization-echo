import type { HiddenState, ValueAnchor } from '@shared/types';
import {
  INITIAL_DIMENSION_MAX,
  INITIAL_DIMENSION_MIN,
  STAGE_LABELS,
  type StageLabel,
  VALUE_ANCHORS,
} from '@shared/engine';

export type { StageLabel };

export interface StageState {
  currentStage: StageLabel;
  dominantDimension: ValueAnchor | null;
  dominantStreak: number;
  previousDominant: ValueAnchor | null;
  pressureCycleCount: number;
  lastPressureWasLow: boolean;
}

export function createInitialStageState(): StageState {
  return {
    currentStage: STAGE_LABELS.seedling,
    dominantDimension: null,
    dominantStreak: 0,
    previousDominant: null,
    pressureCycleCount: 0,
    lastPressureWasLow: true,
  };
}

export function getDominantDimension(state: HiddenState): ValueAnchor | null {
  if (isSeedlingBalanced(state)) return null;

  let best: ValueAnchor = VALUE_ANCHORS[0];
  let bestVal = state[best];
  for (const dim of VALUE_ANCHORS) {
    if (state[dim] > bestVal) {
      best = dim;
      bestVal = state[dim];
    }
  }
  return best;
}

export function isSeedlingBalanced(state: HiddenState): boolean {
  return VALUE_ANCHORS.every(
    (dim) =>
      state[dim] >= INITIAL_DIMENSION_MIN && state[dim] <= INITIAL_DIMENSION_MAX,
  );
}

export function dimensionToStageLabel(dim: ValueAnchor | null): StageLabel {
  if (dim === null) return STAGE_LABELS.seedling;
  return STAGE_LABELS[dim];
}

export interface StageTransitionInput {
  stageState: StageState;
  hiddenState: HiddenState;
  driftPressure: number;
  hadMythicRelease: boolean;
}

export interface StageTransitionResult {
  stageState: StageState;
  stageChanged: boolean;
  newStage: StageLabel;
}

function updateDominantTracking(
  stageState: StageState,
  dominant: ValueAnchor | null,
): StageState {
  if (dominant === stageState.dominantDimension) {
    return { ...stageState, dominantStreak: stageState.dominantStreak + 1 };
  }
  return {
    ...stageState,
    previousDominant: stageState.dominantDimension,
    dominantDimension: dominant,
    dominantStreak: dominant !== null ? 1 : 0,
  };
}

export function evaluateStageTransition(
  input: StageTransitionInput,
): StageTransitionResult {
  const { hiddenState, driftPressure, hadMythicRelease } = input;
  let stageState = input.stageState;
  const dominant = getDominantDimension(hiddenState);
  stageState = updateDominantTracking(stageState, dominant);

  let stageChanged = false;
  let newStage = stageState.currentStage;

  const conditionA =
    stageState.previousDominant !== null &&
    stageState.dominantDimension !== stageState.previousDominant &&
    stageState.dominantStreak >= 2;

  let pressureCycleCount = stageState.pressureCycleCount;
  const lastPressureWasLow = stageState.lastPressureWasLow;

  if (hadMythicRelease) {
    pressureCycleCount = 0;
  } else if (
    lastPressureWasLow &&
    driftPressure >= 30 &&
    driftPressure < 85
  ) {
    pressureCycleCount += 1;
  }

  const conditionB = hadMythicRelease || pressureCycleCount >= 3;

  if ((conditionA || conditionB) && dominant !== null) {
    const candidate = dimensionToStageLabel(dominant);
    if (candidate !== stageState.currentStage) {
      newStage = candidate;
      stageChanged = true;
      pressureCycleCount = 0;
    }
  } else if (
    stageState.currentStage === STAGE_LABELS.seedling &&
    dominant !== null &&
    !isSeedlingBalanced(hiddenState)
  ) {
    newStage = dimensionToStageLabel(dominant);
    stageChanged = newStage !== stageState.currentStage;
  }

  return {
    stageState: {
      ...stageState,
      currentStage: newStage,
      pressureCycleCount,
      lastPressureWasLow: driftPressure < 30,
    },
    stageChanged,
    newStage,
  };
}
