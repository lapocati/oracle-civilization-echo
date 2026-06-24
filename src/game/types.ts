export type Dimension = 'happiness' | 'survival' | 'order' | 'thought';

export type CharacterRole =
  | 'farmer'
  | 'scholar'
  | 'warrior'
  | 'priest'
  | 'ruler'
  | 'merchant';

export type CivilizationStage =
  | 'village'
  | 'settlement'
  | 'town'
  | 'cityState'
  | 'kingdom'
  | 'empire'
  | 'goldenAge'
  | 'ruins';

export type GamePhase =
  | 'BELIEVER_APPEAR'
  | 'ORACLE_ANALYSIS'
  | 'PLAYER_ORACLE'
  | 'ORACLE_SLOT_UPDATE'
  | 'SLOT_REMOVAL'
  | 'STAT_RESOLUTION'
  | 'ORACLE_EXPLAIN'
  | 'CHRONICLE_APPEND'
  | 'TURN_REVEAL'
  | 'GAME_OVER';

export type OracleVisualState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'mute';

export type EndingType =
  | 'goldenAge'
  | 'decline'
  | 'collapse'
  | 'silentGod'
  | 'forgottenGod';

export type GuidanceLevel = 'explicit' | 'silent';

export type FactorEffectType = 'targeted' | 'regressToMean';

export type PlayerChoice = string | 'silence';

export interface OracleCardDefinition {
  id: string;
  displayText: string;
  anchorDimension: Dimension;
}

export interface OracleSlot {
  id: string;
  cardId: string;
  anchorDimension: Dimension;
  activatedTurn: number;
  removed?: boolean;
  customText?: string;
}

export interface FactorDefinition {
  id: string;
  requiredDimensions: Dimension[];
  effectType: FactorEffectType;
  targetDimension?: Dimension;
  magnitude?: number;
  regressionAmount?: number;
  displayName: string;
  logicSeed: string;
}

export interface ActiveFactorInstance {
  factorId: string;
  turn: number;
  contributingSlotIds: string[];
  statDelta: Partial<Record<Dimension, number>>;
}

export interface CharacterAppearance {
  role: CharacterRole;
  turn: number;
  lineText: string;
}

export interface ResolutionResult {
  statsBefore: Record<Dimension, number>;
  statsAfter: Record<Dimension, number>;
  literalDelta: Partial<Record<Dimension, number>>;
  factorInstances: ActiveFactorInstance[];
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

export const DIMENSIONS: Dimension[] = [
  'happiness',
  'survival',
  'order',
  'thought',
];

export const DIMENSION_LABELS: Record<Dimension, string> = {
  happiness: '幸福',
  survival: '生存',
  order: '秩序',
  thought: '思想',
};

export const ENDING_LABELS: Record<EndingType, string> = {
  goldenAge: '黄金时代',
  decline: '凋零',
  collapse: '崩溃',
  silentGod: '失语之神',
  forgottenGod: '遗忘之神',
};
