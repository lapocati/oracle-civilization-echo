import { describe, expect, it } from 'vitest';
import {
  inferOraclePolarity,
  isAntagonisticOracle,
  resolveOraclePolarity,
  withOraclePolarity,
} from '../oraclePolarity.js';
import type { OracleSeed } from '../../types.js';

const benignSeed: OracleSeed = {
  id: 'b1',
  oracle_text: '休耕轮作以滋养土地',
  category: '幸福观',
  intensity: 0.4,
  semantic_origin: 'freeform',
  interpretation_scope: 'behavior',
  cognitive_operation: 'amplify',
  value_anchor: '生命价值',
  createdAt: 1,
};

const malignSeed: OracleSeed = {
  id: 'm1',
  oracle_text: '血祭方得丰饶',
  category: '苦难观',
  intensity: 0.8,
  semantic_origin: 'freeform',
  interpretation_scope: 'behavior',
  cognitive_operation: 'suppress',
  value_anchor: '战争倾向',
  createdAt: 1,
};

describe('oraclePolarity', () => {
  it('infers benign from constructive text', () => {
    expect(inferOraclePolarity(benignSeed)).toBe('benign');
  });

  it('infers malign from antagonistic seed', () => {
    expect(inferOraclePolarity(malignSeed)).toBe('malign');
  });

  it('infers malign from keywords even at low intensity', () => {
    expect(
      inferOraclePolarity({
        ...benignSeed,
        oracle_text: '驱逐弱者方能存活',
        intensity: 0.3,
        cognitive_operation: 'question',
      }),
    ).toBe('malign');
  });

  it('defaults to neutral for ambiguous text', () => {
    expect(
      inferOraclePolarity({
        ...benignSeed,
        oracle_text: '观察星辰运行',
        cognitive_operation: 'question',
        intensity: 0.3,
      }),
    ).toBe('neutral');
  });

  it('resolveOraclePolarity prefers persisted value', () => {
    expect(resolveOraclePolarity({ ...malignSeed, polarity: 'benign' })).toBe(
      'benign',
    );
  });

  it('withOraclePolarity fills missing polarity', () => {
    const filled = withOraclePolarity(benignSeed);
    expect(filled.polarity).toBe('benign');
  });

  it('isAntagonisticOracle detects suppress and high intensity', () => {
    expect(isAntagonisticOracle(benignSeed)).toBe(false);
    expect(isAntagonisticOracle(malignSeed)).toBe(true);
  });
});
