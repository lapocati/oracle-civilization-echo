import { FIXED_PERSPECTIVES } from '@shared/engine';
import type { CharacterRole } from './uiTypes';

const PERSPECTIVE_TO_ROLE: Record<string, CharacterRole> = {
  农夫: 'farmer',
  工匠: 'scholar',
  商旅: 'merchant',
  游商: 'merchant',
  祭司: 'priest',
  长者: 'ruler',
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

export function getInitialPerspectives(): string[] {
  return [...FIXED_PERSPECTIVES];
}

/** @deprecated v8.0 — fixed five perspectives */
export function unlockPerspectivesForStage(
  _unlocked: string[],
  _stage: unknown,
): string[] {
  return [...FIXED_PERSPECTIVES];
}

export function perspectiveToCharacterRole(perspective: string): CharacterRole {
  return PERSPECTIVE_TO_ROLE[perspective] ?? 'farmer';
}

export function getSilhouettePerspective(perspective: string): boolean {
  return !(perspective in PERSPECTIVE_TO_ROLE);
}
