import type { MaturityStage, WorldMaturity, WorldMaturityDimensions } from '../types.js';
import {
  INITIAL_WORLD_MATURITY_OVERALL,
  INITIAL_WORLD_SNAPSHOT_TEXT,
  MATURITY_STAGE_THRESHOLDS,
} from './config.js';

export { INITIAL_WORLD_SNAPSHOT_TEXT };

export function getMaturityStage(overall: number): MaturityStage {
  const value = Math.max(0, Math.min(100, overall));
  if (value <= MATURITY_STAGE_THRESHOLDS.萌芽.max) return '萌芽';
  if (value <= MATURITY_STAGE_THRESHOLDS.成长.max) return '成长';
  if (value <= MATURITY_STAGE_THRESHOLDS.繁荣.max) return '繁荣';
  return '神话';
}

export function createInitialMaturityDimensions(
  overall = INITIAL_WORLD_MATURITY_OVERALL,
): WorldMaturityDimensions {
  return {
    政治秩序: overall,
    经济生产: overall,
    文化信仰: overall,
    社会凝聚: overall,
    对外探索: overall,
  };
}

export function createInitialWorldMaturity(round = 0): WorldMaturity {
  const overall = INITIAL_WORLD_MATURITY_OVERALL;
  return {
    overall,
    dimensions: createInitialMaturityDimensions(overall),
    stage: getMaturityStage(overall),
    round,
  };
}
