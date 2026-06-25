import { describe, expect, it } from 'vitest';
import type { OracleSeed } from '../../types';
import { computeWindowTension, pairTension } from '../windowTension';

function makeSeed(
  partial: Partial<OracleSeed> & Pick<OracleSeed, 'oracle_text' | 'value_anchor' | 'cognitive_operation' | 'category'>,
): OracleSeed {
  return {
    id: partial.id ?? 'x',
    oracle_text: partial.oracle_text,
    category: partial.category,
    intensity: partial.intensity ?? 0.7,
    semantic_origin: 'preset',
    interpretation_scope: partial.interpretation_scope ?? 'worldview',
    cognitive_operation: partial.cognitive_operation,
    value_anchor: partial.value_anchor,
    createdAt: 0,
    isActive: true,
  };
}

describe('pairTension', () => {
  it('scores opposing ops on same anchor as 0.4', () => {
    const a = makeSeed({
      oracle_text: '死亡应该被遗忘',
      value_anchor: '生命价值',
      cognitive_operation: 'suppress',
      category: '生死观',
    });
    const b = makeSeed({
      oracle_text: '牺牲值得永远歌颂',
      value_anchor: '生命价值',
      cognitive_operation: 'amplify',
      category: '生死观',
    });
    expect(pairTension(a, b)).toBe(0.4);
  });

  it('scores natural opposites as 0.3', () => {
    const a = makeSeed({
      oracle_text: '统一比自由更重要',
      value_anchor: '秩序',
      cognitive_operation: 'amplify',
      category: '秩序观',
    });
    const b = makeSeed({
      oracle_text: '权力必须受到怀疑',
      value_anchor: '自由',
      cognitive_operation: 'question',
      category: '秩序观',
    });
    expect(pairTension(a, b)).toBe(0.3);
  });
});

describe('computeWindowTension', () => {
  it('matches the 4-seed example (~12)', () => {
    const window = [
      makeSeed({
        id: '1',
        oracle_text: '死亡应该被遗忘',
        value_anchor: '生命价值',
        cognitive_operation: 'suppress',
        category: '生死观',
      }),
      makeSeed({
        id: '2',
        oracle_text: '牺牲值得永远歌颂',
        value_anchor: '生命价值',
        cognitive_operation: 'amplify',
        category: '生死观',
      }),
      makeSeed({
        id: '3',
        oracle_text: '统一比自由更重要',
        value_anchor: '秩序',
        cognitive_operation: 'amplify',
        category: '秩序观',
      }),
      makeSeed({
        id: '4',
        oracle_text: '权力必须受到怀疑',
        value_anchor: '自由',
        cognitive_operation: 'question',
        category: '秩序观',
      }),
    ];
    expect(computeWindowTension(window)).toBe(12);
  });

  it('returns 0 for single seed', () => {
    expect(computeWindowTension([makeSeed({
      oracle_text: 'x',
      value_anchor: '秩序',
      cognitive_operation: 'amplify',
      category: '秩序观',
    })])).toBe(0);
  });
});
