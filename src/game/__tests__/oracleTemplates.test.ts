import { describe, expect, it } from 'vitest';
import { ORACLE_TEMPLATES } from '../oracleTemplates';

describe('oracleTemplates', () => {
  it('uses construction-oriented preset cards', () => {
    expect(ORACLE_TEMPLATES.length).toBeGreaterThanOrEqual(20);
    expect(ORACLE_TEMPLATES.every((t) => t.intensity <= 0.5)).toBe(true);
    expect(ORACLE_TEMPLATES.some((t) => t.oracle_text === '耕种是美德')).toBe(
      true,
    );
    expect(
      ORACLE_TEMPLATES.some((t) => t.oracle_text === '死亡应该被遗忘'),
    ).toBe(false);
  });
});
