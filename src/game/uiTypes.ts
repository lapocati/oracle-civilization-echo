export type CharacterRole =
  | 'farmer'
  | 'scholar'
  | 'warrior'
  | 'priest'
  | 'ruler'
  | 'merchant';

export type OracleVisualState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'mute';

export type PlayerChoice = string | 'silence';

export interface CharacterAppearance {
  role?: CharacterRole;
  perspective: string;
  turn: number;
  lineText: string;
}

export interface GameConfig {
  literalMagnitude: number;
  collapseThreshold: number;
  goldenAgeThreshold: number;
  silentRatioThreshold: number;
  forgottenRatioThreshold: number;
  maxOracleSlots: number;
  maxTurns: number;
  oracleExplicitGuidanceTurns: number;
  factorRegressionDefaultAmount: number;
  enableDuplicateCard: boolean;
  statMin: number;
  statMax: number;
  regressionMean: number;
}

/** @deprecated Legacy mock UI slot — replaced by OracleSeed in Phase 3 */
export type Dimension = 'happiness' | 'survival' | 'order' | 'thought';

/** @deprecated Legacy mock UI */
export interface OracleCardDefinition {
  id: string;
  displayText: string;
  anchorDimension: Dimension;
}

/** @deprecated Legacy mock UI */
export interface OracleSlot {
  id: string;
  cardId: string;
  anchorDimension: Dimension;
  activatedTurn: number;
  removed?: boolean;
  customText?: string;
}
