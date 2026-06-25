import { STAGE_PERSPECTIVE_UNLOCKS, type StageLabel } from '@shared/engine';
import type { CharacterRole } from './uiTypes';

const PERSPECTIVE_TO_ROLE: Record<string, CharacterRole> = {
  农夫: 'farmer',
  工匠: 'scholar',
  游商: 'merchant',
  祭司: 'priest',
  信众: 'priest',
  文书官: 'scholar',
  士兵: 'warrior',
  航海者: 'merchant',
  地图师: 'scholar',
  老兵: 'warrior',
  边民: 'farmer',
  族长: 'ruler',
  守墓人: 'priest',
  流民: 'farmer',
  独居者: 'farmer',
  医者: 'scholar',
  送葬人: 'priest',
  说书人: 'scholar',
  历法官: 'ruler',
};

const INITIAL_PERSPECTIVES = STAGE_PERSPECTIVE_UNLOCKS['萌芽时代'];

export function getInitialPerspectives(): string[] {
  return [...INITIAL_PERSPECTIVES];
}

export function unlockPerspectivesForStage(
  unlocked: string[],
  stage: StageLabel,
): string[] {
  const additions = STAGE_PERSPECTIVE_UNLOCKS[stage] ?? [];
  const set = new Set(unlocked);
  for (const p of additions) {
    set.add(p);
  }
  return [...set];
}

export function perspectiveToCharacterRole(perspective: string): CharacterRole {
  return PERSPECTIVE_TO_ROLE[perspective] ?? 'farmer';
}

export function getSilhouettePerspective(perspective: string): boolean {
  return !(perspective in PERSPECTIVE_TO_ROLE);
}
