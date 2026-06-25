import { describe, expect, it } from 'vitest';
import { pickMythicEchoPerspective, shouldIncludeSceneGuide } from '../cycleHelpers';

describe('shouldIncludeSceneGuide', () => {
  it('forces guide after mythic release', () => {
    expect(shouldIncludeSceneGuide(5, 0, true)).toBe(true);
  });

  it('triggers every 3 rounds when last was at 0', () => {
    expect(shouldIncludeSceneGuide(3, 0, false)).toBe(true);
    expect(shouldIncludeSceneGuide(2, 0, false)).toBe(false);
  });

  it('forces guide when gap reaches 6', () => {
    expect(shouldIncludeSceneGuide(10, 4, false)).toBe(true);
  });

  it('suppresses guide when gap is below 2', () => {
    expect(shouldIncludeSceneGuide(1, 0, false)).toBe(false);
  });
});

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
