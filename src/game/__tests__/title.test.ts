import { describe, expect, it } from 'vitest';
import type { HiddenState, OracleSeed } from '@shared/types';
import { computeDivineTitle } from '../title';
import { createInitialHiddenState } from '../hiddenState';

function seed(partial: Partial<OracleSeed> & Pick<OracleSeed, 'category'>): OracleSeed {
  return {
    id: 's1',
    oracle_text: '测试神谕',
    intensity: 0.7,
    semantic_origin: 'preset',
    interpretation_scope: 'worldview',
    cognitive_operation: 'question',
    value_anchor: '秩序',
    createdAt: Date.now(),
    isActive: true,
    ...partial,
  };
}

describe('computeDivineTitle', () => {
  it('returns a title from the fixed library', () => {
    const hidden = createInitialHiddenState();
    const result = computeDivineTitle(hidden, []);
    expect(result.title.length).toBeGreaterThan(0);
    expect(result.rationale).toContain(result.title);
  });

  it('weights dominant dimension', () => {
    const hidden: HiddenState = {
      ...createInitialHiddenState(),
      秩序: 90,
      自由: 20,
    };
    const result = computeDivineTitle(hidden, []);
    expect(result.title).toBe('秩序之神');
  });

  it('weights question-heavy oracle history toward 怀疑之神', () => {
    const hidden = createInitialHiddenState();
    const history = [
      seed({ category: '秩序观', cognitive_operation: 'question' }),
      seed({ category: '权力观', cognitive_operation: 'question' }),
      seed({ category: '幸福观', cognitive_operation: 'question' }),
    ];
    const result = computeDivineTitle(hidden, history);
    expect(result.title).toBe('怀疑之神');
  });
});
