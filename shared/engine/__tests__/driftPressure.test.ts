import { describe, expect, it } from 'vitest';
import type { HiddenState, OracleSeed } from '../../types';
import {
  accumulateDriftPressure,
  applyMythicRelease,
  countRepeatedOracleTextStreak,
  countSameAnchorStreak,
} from '../driftPressure';

function seed(anchor: OracleSeed['value_anchor'], intensity = 0.5): OracleSeed {
  return {
    id: 's',
    oracle_text: 'test',
    category: '秩序观',
    intensity,
    semantic_origin: 'preset',
    interpretation_scope: 'worldview',
    cognitive_operation: 'amplify',
    value_anchor: anchor,
    createdAt: 0,
    isActive: true,
  };
}

function state(overrides: Partial<HiddenState> = {}): HiddenState {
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
    ...overrides,
  };
}

describe('accumulateDriftPressure', () => {
  it('adds silence bonus', () => {
    const result = accumulateDriftPressure({
      hiddenState: state(),
      activeWindow: [],
      currentSeed: seed('秩序'),
      isSilence: true,
      sameAnchorStreak: 0,
      repeatedTextStreak: 0,
    });
    expect(result.increments.silence).toBe(5);
  });

  it('applies natural decay', () => {
    const result = accumulateDriftPressure({
      hiddenState: state(),
      activeWindow: [],
      currentSeed: seed('秩序'),
      isSilence: false,
      sameAnchorStreak: 0,
      repeatedTextStreak: 0,
    });
    expect(result.increments.natural_decay).toBe(-5);
  });

  it('adds same anchor streak bonus', () => {
    const result = accumulateDriftPressure({
      hiddenState: state(),
      activeWindow: [],
      currentSeed: seed('秩序'),
      isSilence: false,
      sameAnchorStreak: 2,
      repeatedTextStreak: 0,
    });
    expect(result.increments.same_anchor_streak).toBe(10);
  });

  it('adds +8 when same oracle_text repeated 3 consecutive rounds', () => {
    const history = [
      { ...seed('秩序'), oracle_text: '法律高于人情' },
      { ...seed('秩序'), oracle_text: '法律高于人情' },
      { ...seed('秩序'), oracle_text: '法律高于人情' },
    ];
    const repeatedTextStreak = countRepeatedOracleTextStreak(
      history,
      '法律高于人情',
    );
    expect(repeatedTextStreak).toBe(2);
    const result = accumulateDriftPressure({
      hiddenState: state(),
      activeWindow: [],
      currentSeed: history[2]!,
      isSilence: false,
      sameAnchorStreak: 0,
      repeatedTextStreak,
    });
    expect(result.increments.repeated_oracle_text).toBe(8);
  });
});

describe('applyMythicRelease', () => {
  it('zeros drift_pressure on mythic release', () => {
    const next = applyMythicRelease(
      state({ drift_pressure: 90 }),
      0.95,
      true,
    );
    expect(next.drift_pressure).toBe(0);
  });
});

describe('countRepeatedOracleTextStreak', () => {
  it('returns prior consecutive matches excluding current', () => {
    const a = { ...seed('秩序'), oracle_text: '统一比自由更重要' };
    const b = { ...seed('秩序'), oracle_text: '统一比自由更重要' };
    const c = { ...seed('秩序'), oracle_text: '法律高于人情' };
    expect(countRepeatedOracleTextStreak([a], a.oracle_text)).toBe(0);
    expect(countRepeatedOracleTextStreak([a, b], b.oracle_text)).toBe(1);
    expect(countRepeatedOracleTextStreak([a, b, c], c.oracle_text)).toBe(0);
  });
});

describe('countSameAnchorStreak', () => {
  it('counts consecutive same anchors excluding current', () => {
    const history = [seed('秩序'), seed('秩序'), seed('自由')];
    expect(countSameAnchorStreak(history, '自由')).toBe(0);
    expect(countSameAnchorStreak([...history, seed('自由')], '自由')).toBe(1);
  });
});
