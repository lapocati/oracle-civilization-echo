import type { GameConfig } from './types';

export const GAME_CONFIG: GameConfig = {
  literalMagnitude: 1,
  collapseThreshold: 0,
  goldenAgeThreshold: 3,
  silentRatioThreshold: 0.4,
  forgottenRatioThreshold: 0.5,
  maxOracleSlots: 4,
  maxTurns: 5,
  oracleExplicitGuidanceTurns: 3,
  factorRegressionDefaultAmount: 1,
  enableDuplicateCard: false,
  statMin: 0,
  statMax: 5,
  regressionMean: 3,
};
