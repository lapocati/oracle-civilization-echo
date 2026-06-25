import { describe, expect, it } from 'vitest';
import type { HiddenState } from '@shared/types';
import {
  createInitialStageState,
  dimensionToStageLabel,
  evaluateStageTransition,
  getDominantDimension,
} from '../stage';

function balancedState(): HiddenState {
  return {
    自由: 50,
    秩序: 50,
    信仰: 50,
    生命价值: 50,
    集体主义: 50,
    好奇心: 50,
    战争倾向: 50,
    传统性: 50,
    drift_pressure: 10,
  };
}

describe('stage', () => {
  it('starts in 萌芽时代 with balanced state', () => {
    const s = createInitialStageState();
    expect(s.currentStage).toBe('萌芽时代');
    expect(getDominantDimension(balancedState())).toBeNull();
  });

  it('maps dominant dimension to stage label', () => {
    const st = { ...balancedState(), 秩序: 75 };
    expect(dimensionToStageLabel(getDominantDimension(st)!)).toBe('律法时代');
  });

  it('transitions after dominant stable 2 rounds', () => {
    let stageState = createInitialStageState();
    const highOrder = { ...balancedState(), 秩序: 80, 自由: 40 };

    const r1 = evaluateStageTransition({
      stageState,
      hiddenState: highOrder,
      driftPressure: 20,
      hadMythicRelease: false,
    });
    stageState = r1.stageState;
    expect(r1.stageChanged).toBe(true);
    expect(r1.newStage).toBe('律法时代');

    const r2 = evaluateStageTransition({
      stageState,
      hiddenState: highOrder,
      driftPressure: 20,
      hadMythicRelease: false,
    });
    expect(r2.stageChanged).toBe(false);
  });
});
