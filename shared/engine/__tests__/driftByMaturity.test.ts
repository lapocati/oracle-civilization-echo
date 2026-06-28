import { describe, expect, it } from 'vitest';
import {
  DRIFT_CAP_BY_MATURITY,
  OUTCOME_EXTENSION_TARGET,
  buildOutcomeRetryHint,
  buildSeverityRetryHint,
  computeDriftFloor,
  downgradeDriftToCap,
  hasConsecutiveMisreads,
  hasNegativeProductionNarrative,
  isAntagonisticOracle,
  normalizeOutcome,
  upgradeDriftToFloor,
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

  it('upgrades drift to floor', () => {
    expect(upgradeDriftToFloor('low', 'mid')).toBe('mid');
    expect(upgradeDriftToFloor('high', 'mid')).toBe('high');
  });

  it('defines extension targets by stage', () => {
    expect(OUTCOME_EXTENSION_TARGET.萌芽).toBe(0.35);
    expect(OUTCOME_EXTENSION_TARGET.成长).toBe(0.45);
    expect(OUTCOME_EXTENSION_TARGET.繁荣).toBe(0.25);
    expect(OUTCOME_EXTENSION_TARGET.神话).toBe(0.15);
  });
});

describe('computeDriftFloor', () => {
  it('returns null at or below 50', () => {
    expect(computeDriftFloor(50)).toBeNull();
    expect(computeDriftFloor(25)).toBeNull();
  });

  it('ramps floor with overall above 50', () => {
    expect(computeDriftFloor(55)).toBe('low');
    expect(computeDriftFloor(65)).toBe('mid');
    expect(computeDriftFloor(75)).toBe('high');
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

  it('keeps positive misread in 萌芽', () => {
    const result = normalizeOutcome({
      outcome: 'misread',
      drift: 'low',
      causalNarrative: '长老听岔了神谕，却意外促成轮值互助。',
      maturityStage: '萌芽',
      currentOracleSeed: baseSeed,
    });
    expect(result.outcome).toBe('misread');
    expect(result.drift).toBe('low');
    expect(result.flipped).toBe(false);
  });

  it('keeps misread on global collapse narrative in early stages (no flip)', () => {
    const result = normalizeOutcome({
      outcome: 'misread',
      drift: 'low',
      causalNarrative: '土地渐瘠，收成反不如前。',
      maturityStage: '成长',
      recentOutcomes: ['misread', 'misread'],
      currentOracleSeed: baseSeed,
    });
    expect(result.outcome).toBe('misread');
    expect(result.flipped).toBe(false);
  });

  it('keeps misread on negative production narrative in early stages (no flip)', () => {
    const result = normalizeOutcome({
      outcome: 'misread',
      drift: 'low',
      causalNarrative: '土地渐瘠，收成反不如前。',
      maturityStage: '成长',
      currentOracleSeed: baseSeed,
    });
    expect(result.outcome).toBe('misread');
    expect(result.flipped).toBe(false);
  });

  it('allows higher drift for malign misread in early stage', () => {
    const malignSeed: OracleSeed = {
      ...baseSeed,
      oracle_text: '血祭方得丰饶',
      polarity: 'malign',
      cognitive_operation: 'suppress',
      intensity: 0.8,
    };
    const result = normalizeOutcome({
      outcome: 'misread',
      drift: 'mid',
      causalNarrative: '坊间曲解血祭之谕，各执一词。',
      maturityStage: '成长',
      currentOracleSeed: malignSeed,
    });
    expect(result.outcome).toBe('misread');
    expect(result.drift).toBe('mid');
  });

  it('keeps misread on consecutive misreads without negative production', () => {
    const result = normalizeOutcome({
      outcome: 'misread',
      drift: 'low',
      causalNarrative: '他们各执一词，却渐渐形成节庆惯例。',
      maturityStage: '成长',
      recentOutcomes: ['misread', 'misread'],
      currentOracleSeed: baseSeed,
    });
    expect(result.outcome).toBe('misread');
  });

  it('raises misread drift floor when overall exceeds 50', () => {
    const result = normalizeOutcome({
      outcome: 'misread',
      drift: 'low',
      causalNarrative: '派系各执一词，仪式渐趋僵化。',
      maturityStage: '繁荣',
      maturityOverall: 68,
    });
    expect(result.outcome).toBe('misread');
    expect(result.drift).toBe('mid');
  });
});

describe('buildOutcomeRetryHint', () => {
  it('requires misread after extension streak in early stage', () => {
    const hint = buildOutcomeRetryHint({
      maturityStage: '萌芽',
      maturityOverall: 12,
      recentOutcomes: ['extension', 'extension', 'extension'],
      currentOutcome: 'extension',
      currentCausalNarrative: '他们领会神谕。',
    });
    expect(hint).toContain('必须产出 misread');
  });

  it('requires misread when late stage has too many extensions', () => {
    const hint = buildOutcomeRetryHint({
      maturityStage: '繁荣',
      maturityOverall: 60,
      recentOutcomes: ['extension', 'extension', 'extension', 'extension'],
      currentOutcome: 'extension',
      currentCausalNarrative: '他们领会神谕。',
    });
    expect(hint).toContain('必须产出 misread');
    expect(hint).toContain('low');
  });

  it('returns null when quota is satisfied', () => {
    const hint = buildOutcomeRetryHint({
      maturityStage: '萌芽',
      maturityOverall: 12,
      recentOutcomes: ['extension', 'extension', 'extension'],
      currentOutcome: 'misread',
      currentCausalNarrative: '长老听岔了谕，却促成互助。',
    });
    expect(hint).toBeNull();
  });

  it('triggers severity hint for benign oracle with global collapse', () => {
    const hint = buildSeverityRetryHint(
      'benign',
      '萌芽',
      '土地板结，谷仓见底。',
    );
    expect(hint).toContain('因果校验');
  });

  it('triggers downgrade hint for malign oracle with global collapse in early stage', () => {
    const hint = buildSeverityRetryHint(
      'malign',
      '成长',
      '土地板结，无人收割。',
    );
    expect(hint).toContain('损害降级');
  });

  it('triggers anti-spiral hint for consecutive global collapse with benign polarity', () => {
    const hint = buildOutcomeRetryHint({
      maturityStage: '成长',
      maturityOverall: 35,
      recentOutcomes: ['misread', 'misread', 'misread'],
      recentCausalTexts: ['土地渐瘠', '谷仓见底', '收成凋敝'],
      currentOutcome: 'misread',
      currentCausalNarrative: '土地板结，无人收割。',
      currentOraclePolarity: 'benign',
    });
    expect(hint).toContain('因果校验');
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
