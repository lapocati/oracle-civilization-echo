import { describe, expect, it } from 'vitest';
import {
  FREEFORM_ORACLE_MAX_LENGTH,
  countCjkChars,
  isLeakedOracleText,
  isValidFreeOracleInput,
} from '../oracleInput.js';

describe('oracleInput', () => {
  it('accepts valid construction freeform', () => {
    expect(isValidFreeOracleInput('耕种是美德')).toBe(true);
    expect(isValidFreeOracleInput('发展科技鼓励创新')).toBe(true);
  });

  it('rejects invalid inputs', () => {
    expect(isValidFreeOracleInput('?')).toBe(false);
    expect(isValidFreeOracleInput('777777777')).toBe(false);
    expect(isValidFreeOracleInput('')).toBe(false);
    expect(isValidFreeOracleInput('a')).toBe(false);
  });

  it('enforces max length', () => {
    expect(FREEFORM_ORACLE_MAX_LENGTH).toBe(9);
    expect(isValidFreeOracleInput('一二三四五六七八九')).toBe(true);
    expect(isValidFreeOracleInput('一二三四五六七八九十')).toBe(false);
  });

  it('counts cjk chars', () => {
    expect(countCjkChars('耕种是美德')).toBe(5);
    expect(countCjkChars('123')).toBe(0);
  });

  it('detects leaked oracle text', () => {
    expect(isLeakedOracleText('标准化后的神谕文本（保持原文）')).toBe(true);
    expect(isLeakedOracleText('耕种是美德')).toBe(false);
  });
});
