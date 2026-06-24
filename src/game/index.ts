export { GAME_CONFIG } from './config';
export {
  addFreeformSlot,
  addSlotFromCard,
  canActivateCard,
  clampStat,
  createInitialStats,
  createSlotId,
  determineEnding,
  getActiveDimensionSet,
  getCardDisplayText,
  getGuidanceLevel,
  isCollapsed,
  isSilenceChoice,
  pushOracleSlot,
  resetSlotCounter,
  resolveStats,
  statToFillPercent,
} from './engine';
export { FACTORS, FACTOR_MAP } from './factors';
export { ORACLE_CARDS, ORACLE_CARD_MAP } from './oracleCards';
export type {
  ActiveFactorInstance,
  CharacterAppearance,
  CharacterRole,
  CivilizationStage,
  Dimension,
  EndingType,
  GamePhase,
  GuidanceLevel,
  OracleSlot,
  OracleVisualState,
  PlayerChoice,
  ResolutionResult,
} from './types';
export {
  DIMENSIONS,
  DIMENSION_LABELS,
  ENDING_LABELS,
} from './types';
