import { describe, expect, it } from 'vitest';
import {
  chroniclePrefix,
  formatChronicleText,
  isValidChronicleText,
  validateChronicleText,
} from '../chronicle.js';

describe('chronicle', () => {
  it('builds Chinese-numeral prefix', () => {
    expect(chroniclePrefix(1)).toBe('第一纪元，');
    expect(chroniclePrefix(3)).toBe('第三纪元，');
    expect(chroniclePrefix(12)).toBe('第十二纪元，');
  });

  it('formats suffix with length cap', () => {
    const text = formatChronicleText(1, '世界在神谕下悄然偏移。');
    expect(text).toBe('第一纪元，世界在神谕下悄然偏移。');
    expect(text.length).toBeLessThanOrEqual(30);
  });

  it('strips duplicate prefix from suffix', () => {
    const text = formatChronicleText(2, '第二纪元，重复前缀应被移除。');
    expect(text.startsWith('第二纪元，')).toBe(true);
    expect(text).not.toContain('第二纪元，第二纪元');
  });

  it('validates Chinese and legacy Arabic prefixes', () => {
    expect(isValidChronicleText('第一纪元，天空沉寂。')).toBe(true);
    expect(isValidChronicleText('第1纪元，旧格式兼容。')).toBe(true);
    expect(isValidChronicleText('纪元开始了')).toBe(false);
  });

  it('validateChronicleText throws on invalid input', () => {
    expect(() => validateChronicleText('无效编年史')).toThrow();
    expect(validateChronicleText('第三纪元，简短。')).toBe('第三纪元，简短。');
  });
});
