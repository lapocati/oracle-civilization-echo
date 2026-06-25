import { describe, expect, it } from 'vitest';
import {
  getInitialPerspectives,
  perspectiveToCharacterRole,
  unlockPerspectivesForStage,
} from '../perspectives';

describe('perspectives', () => {
  it('returns five fixed v8 perspectives', () => {
    expect(getInitialPerspectives()).toEqual([
      '农夫',
      '工匠',
      '祭司',
      '商旅',
      '长者',
    ]);
  });

  it('unlockPerspectivesForStage is a no-op in v8', () => {
    const base = getInitialPerspectives();
    const after = unlockPerspectivesForStage(base, '神启时代');
    expect(after).toEqual(base);
  });

  it('maps perspective to character role for avatars', () => {
    expect(perspectiveToCharacterRole('农夫')).toBe('farmer');
    expect(perspectiveToCharacterRole('商旅')).toBe('merchant');
    expect(perspectiveToCharacterRole('祭司')).toBe('priest');
  });
});
