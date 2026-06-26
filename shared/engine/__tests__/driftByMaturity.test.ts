import { describe, expect, it } from 'vitest';
import {
  DRIFT_CAP_BY_MATURITY,
  OUTCOME_EXTENSION_TARGET,
  downgradeDriftToCap,
  hasConsecutiveMisreads,
  hasNegativeProductionNarrative,
  isAntagonisticOracle,
  normalizeOutcome,
} from '../driftByMaturity.js';
import type { OracleSeed } from '../../types.js';

const baseSeed: OracleSeed = {
  id: 'seed-1',
  oracle_text: '休耕轮作以滋养土地',
  category: '幸福观',
  intensity: 0.4,
  semantic_origin: 'freeform',
  interpretation_scope: 'behavior',
  cognitive_operation: 'amplify',
  value_anchor: '生命价值',
  createdAt: 1,
};

describe('driftByMaturity', () => {
  it('caps drift by maturity stage', () => {
    expect(DRIFT_CAP_BY_MATURITY.萌芽).toBe('low');
    expect(DRIFT_CAP_BY_MATURITY.成长).toBe('mid');
    expect(DRIFT_CAP_BY_MATURITY.繁荣).toBe('high');
    expect(DRIFT_CAP_BY_MATURITY.神话).toBe('mythic');
  });

  it('downgrades drift above cap', () => {
    expect(downgradeDriftToCap('high', 'low')).toBe('low');
    expect(downgradeDriftToCap('mythic', 'mid')).toBe('mid');
    expect(downgradeDriftToCap('mid', 'high')).toBe('mid');
  });

  it('defines extension targets by stage', () => {
    expect(OUTCOME_EXTENSION_TARGET.萌芽).toBe(0.7);
    expect(OUTCOME_EXTENSION_TARGET.成长).toBe(0.5);
    expect(OUTCOME_EXTENSION_TARGET.繁荣).toBe(0.3);
  });
});

describe('normalizeOutcome', () => {
  it('forces extension drift to low', () => {
    const result = normalizeOutcome({
      outcome: 'extension',
      drift: 'mid',
      causalNarrative: '他们领会神谕，渐渐落实耕作。',
      maturityStage: '成长',
    });
    expect(result.outcome).toBe('extension');
    expect(result.drift).toBe('low');
  });

  it('flips misread to extension in 萌芽 for non-antagonistic oracle', () => {
    const result = normalizeOutcome({
      outcome: 'misread',
      drift: 'low',
      causalNarrative: '长老听岔了神谕。',
      maturityStage: '萌芽',
      currentOracleSeed: baseSeed,
    });
    expect(result.outcome).toBe('extension');
    expect(result.flipped).toBe(true);
  });

  it('keeps misread for antagonistic oracle in 萌芽', () => {
    const antagonistic: OracleSeed = {
      ...baseSeed,
      intensity: 0.9,
      cognitive_operation: 'suppress',
    };
    const result = normalizeOutcome({
      outcome: 'misread',
      drift: 'low',
      causalNarrative: '长老听岔了神谕。',
      maturityStage: '萌芽',
      currentOracleSeed: antagonistic,
    });
    expect(result.outcome).toBe('misread');
  });

  it('flips on consecutive misreads in early stages', () => {
    const result = normalizeOutcome({
      outcome: 'misread',
      drift: 'low',
      causalNarrative: '他们各执一词。',
      maturityStage: '成长',
      recentOutcomes: ['misread', 'misread'],
      currentOracleSeed: { ...baseSeed, intensity: 0.9, cognitive_operation: 'suppress' },
    });
    expect(result.outcome).toBe('extension');
    expect(result.reason).toContain('连续误解');
  });

  it('flips negative production narrative in early stages', () => {
    const result = normalizeOutcome({
      outcome: 'misread',
      drift: 'low',
      causalNarrative: '土地渐瘠，收成反不如前。',
      maturityStage: '成长',
      currentOracleSeed: { ...baseSeed, intensity: 0.9, cognitive_operation: 'suppress' },
    });
    expect(result.outcome).toBe('extension');
  });
});

describe('outcome helpers', () => {
  it('detects antagonistic oracle', () => {
    expect(isAntagonisticOracle(baseSeed)).toBe(false);
    expect(
      isAntagonisticOracle({ ...baseSeed, cognitive_operation: 'suppress' }),
    ).toBe(true);
  });

  it('detects negative production keywords', () => {
    expect(hasNegativeProductionNarrative('谷仓见底')).toBe(true);
    expect(hasNegativeProductionNarrative('渐渐落实耕作')).toBe(false);
  });

  it('detects consecutive misreads', () => {
    expect(hasConsecutiveMisreads(['misread', 'misread'])).toBe(true);
    expect(hasConsecutiveMisreads(['extension', 'misread'])).toBe(false);
  });
});
