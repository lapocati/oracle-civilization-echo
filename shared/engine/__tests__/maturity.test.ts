import { describe, expect, it } from 'vitest';
import {
  createInitialWorldMaturity,
  getMaturityStage,
  INITIAL_WORLD_SNAPSHOT_TEXT,
} from '../maturity';
import {
  INITIAL_WORLD_MATURITY_OVERALL,
  MATURITY_STAGE_THRESHOLDS,
} from '../config';

describe('getMaturityStage', () => {
  it('maps overall score to four maturity stages', () => {
    expect(getMaturityStage(MATURITY_STAGE_THRESHOLDS.萌芽.min)).toBe('萌芽');
    expect(getMaturityStage(MATURITY_STAGE_THRESHOLDS.萌芽.max)).toBe('萌芽');
    expect(getMaturityStage(MATURITY_STAGE_THRESHOLDS.成长.min)).toBe('成长');
    expect(getMaturityStage(MATURITY_STAGE_THRESHOLDS.繁荣.min)).toBe('繁荣');
    expect(getMaturityStage(MATURITY_STAGE_THRESHOLDS.神话.min)).toBe('神话');
    expect(getMaturityStage(100)).toBe('神话');
  });

  it('clamps out-of-range values', () => {
    expect(getMaturityStage(-5)).toBe('萌芽');
    expect(getMaturityStage(150)).toBe('神话');
  });
});

describe('createInitialWorldMaturity', () => {
  it('starts at 5% in 萌芽 stage', () => {
    const maturity = createInitialWorldMaturity();
    expect(maturity.overall).toBe(INITIAL_WORLD_MATURITY_OVERALL);
    expect(maturity.stage).toBe('萌芽');
    expect(maturity.dimensions.政治秩序).toBe(INITIAL_WORLD_MATURITY_OVERALL);
    expect(INITIAL_WORLD_SNAPSHOT_TEXT).toContain('荒原');
  });
});
