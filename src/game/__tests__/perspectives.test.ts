import { describe, expect, it } from 'vitest';
import {
  getInitialPerspectives,
  perspectiveToCharacterRole,
  unlockPerspectivesForStage,
} from '../perspectives';

describe('perspectives', () => {
  it('starts with 3 initial perspectives', () => {
    const initial = getInitialPerspectives();
    expect(initial).toEqual(['农夫', '工匠', '游商']);
  });

  it('only grows the pool on stage unlock', () => {
    const base = getInitialPerspectives();
    const after = unlockPerspectivesForStage(base, '神启时代');
    expect(after).toContain('农夫');
    expect(after).toContain('祭司');
    expect(after).toContain('信众');
    expect(after.length).toBeGreaterThan(base.length);

    const again = unlockPerspectivesForStage(after, '萌芽时代');
    expect(again.length).toBe(after.length);
  });

  it('maps perspective to character role for avatars', () => {
    expect(perspectiveToCharacterRole('农夫')).toBe('farmer');
    expect(perspectiveToCharacterRole('祭司')).toBe('priest');
  });
});
