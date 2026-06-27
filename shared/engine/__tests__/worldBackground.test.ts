import { describe, expect, it } from 'vitest';
import { getWorldBackgroundIndex } from '../worldBackground';

describe('getWorldBackgroundIndex', () => {
  it('maps overall maturity to four background stages', () => {
    expect(getWorldBackgroundIndex(5)).toBe(0);
    expect(getWorldBackgroundIndex(14)).toBe(0);
    expect(getWorldBackgroundIndex(15)).toBe(1);
    expect(getWorldBackgroundIndex(34)).toBe(1);
    expect(getWorldBackgroundIndex(35)).toBe(2);
    expect(getWorldBackgroundIndex(54)).toBe(2);
    expect(getWorldBackgroundIndex(55)).toBe(3);
    expect(getWorldBackgroundIndex(70)).toBe(3);
    expect(getWorldBackgroundIndex(100)).toBe(3);
  });

  it('clamps out-of-range values', () => {
    expect(getWorldBackgroundIndex(-5)).toBe(0);
    expect(getWorldBackgroundIndex(150)).toBe(3);
  });
});
