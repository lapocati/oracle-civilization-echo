import { describe, expect, it } from 'vitest';
import type { HiddenState } from '../../types';
import { applyLayer2Delta, getDeltaStepSize } from '../dimensionDelta';

function baseState(): HiddenState {
  return {
    自由: 50,
    秩序: 50,
    信仰: 50,
    生命价值: 50,
    集体主义: 50,
    好奇心: 50,
    战争倾向: 50,
    传统性: 50,
    drift_pressure: 25,
  };
}

describe('getDeltaStepSize', () => {
  it('scales by interpretation_drift band', () => {
    expect(getDeltaStepSize(0.2)).toBe(5);
    expect(getDeltaStepSize(0.5)).toBe(10);
    expect(getDeltaStepSize(0.75)).toBe(15);
    expect(getDeltaStepSize(0.95)).toBe(20);
  });
});

describe('applyLayer2Delta', () => {
  it('applies ↑ and ↓ with clamping', () => {
    const next = applyLayer2Delta(
      { ...baseState(), 生命价值: 98 },
      { 生命价值: '↑', 战争倾向: '↓' },
      0.95,
      '生命价值',
    );
    expect(next.生命价值).toBe(100);
    expect(next.战争倾向).toBe(30);
  });

  it('leaves → dimensions unchanged', () => {
    const before = baseState();
    const next = applyLayer2Delta(
      before,
      { 秩序: '↑' },
      0.2,
      '秩序',
    );
    expect(next.自由).toBe(before.自由);
    expect(next.秩序).toBe(55);
  });
});
