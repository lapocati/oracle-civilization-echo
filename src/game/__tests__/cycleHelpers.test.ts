import { describe, expect, it } from 'vitest';
import { pickMythicEchoPerspective } from '../cycleHelpers';

describe('pickMythicEchoPerspective', () => {
  it('prefers a perspective not used in the main batch', () => {
    const unlocked = ['农夫', '工匠', '游商'];
    const used = ['农夫', '工匠'];
    const picked = pickMythicEchoPerspective(unlocked, used);
    expect(picked).toBe('游商');
  });

  it('falls back to any unlocked perspective when all are used', () => {
    const unlocked = ['农夫', '工匠'];
    const picked = pickMythicEchoPerspective(unlocked, ['农夫', '工匠']);
    expect(unlocked).toContain(picked);
  });
});
