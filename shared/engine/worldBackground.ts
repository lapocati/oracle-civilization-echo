export const WORLD_BACKGROUND_THRESHOLDS = [15, 35, 55, 70] as const;

export const WORLD_BACKGROUND_STAGE_COUNT = 4;

export function getWorldBackgroundIndex(overall: number): number {
  const value = Math.max(0, Math.min(100, overall));
  let index = 0;
  for (const threshold of WORLD_BACKGROUND_THRESHOLDS) {
    if (value >= threshold) index++;
    else break;
  }
  return Math.min(index, WORLD_BACKGROUND_STAGE_COUNT - 1);
}
