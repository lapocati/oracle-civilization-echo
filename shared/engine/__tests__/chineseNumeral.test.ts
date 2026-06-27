import { describe, expect, it } from 'vitest';
import { toChineseNumeral } from '../chineseNumeral.js';

describe('toChineseNumeral', () => {
  it('converts 1–10', () => {
    expect(toChineseNumeral(1)).toBe('一');
    expect(toChineseNumeral(9)).toBe('九');
    expect(toChineseNumeral(10)).toBe('十');
  });

  it('converts teens', () => {
    expect(toChineseNumeral(11)).toBe('十一');
    expect(toChineseNumeral(19)).toBe('十九');
  });

  it('converts tens and compound numbers', () => {
    expect(toChineseNumeral(20)).toBe('二十');
    expect(toChineseNumeral(21)).toBe('二十一');
    expect(toChineseNumeral(99)).toBe('九十九');
  });

  it('falls back to Arabic beyond 99', () => {
    expect(toChineseNumeral(100)).toBe('100');
  });
});
