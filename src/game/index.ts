export { GAME_CONFIG } from './config';

// PRD 8-dim engine
export {
  createInitialHiddenState,
  computePreRoundPressure,
  processLayer2Result,
  isBalancedSeedlingState,
} from './hiddenState';
export {
  createInitialStageState,
  evaluateStageTransition,
  getDominantDimension,
  dimensionToStageLabel,
  isSeedlingBalanced,
} from './stage';
export type { StageLabel, StageState, StageTransitionResult } from './stage';
export {
  getInitialPerspectives,
  unlockPerspectivesForStage,
  perspectiveToCharacterRole,
} from './perspectives';
export {
  createSeedId,
  resetSeedCounter,
  buildOracleSeed,
  buildFreeformSeed,
  pushOracleSeed,
  getActiveWindow,
  excludeCategoriesFromWindow,
} from './slots';
export { computeDivineTitle } from './title';
export {
  formatChronicleText,
  isValidChronicleText,
  validateChronicleText,
} from './chronicle';
export {
  OPENING_ORACLE_SPEECH,
  OPENING_VILLAGER_SPEECHES,
  buildOpeningVillagerSpeeches,
} from './opening';
export {
  ORACLE_TEMPLATES,
  ORACLE_TEMPLATE_MAP,
  pickRandomTemplate,
  pickRandomTemplateId,
} from './oracleTemplates';
export type { OracleTemplate } from './oracleTemplates';
export {
  normalizeOracle,
  generateEvent,
  generateNarrative,
  fetchSilenceStatusVillagers,
  recommendCards,
  pickOracleFallbackSpeech,
} from './cycleApi';
export {
  computeVillagerCount,
  shouldIncludeSceneGuide,
  pickPerspectivesForRound,
  generatedEventsToCivilization,
  buildWorldStateSnapshot,
  resolveValueAnchorForLayer2,
  villagerSpeechesToAppearance,
  isMythicPressure,
} from './cycleHelpers';
export {
  buildInitialCandidates,
  buildNextCandidates,
  isSilenceChoice,
} from './candidates';
export type { CandidateCard, CandidateCardSource } from './candidates';
export { applySilencePressure, nextConsecutiveSilenceCount } from './silence';
export {
  ROLE_LABELS,
  ROLE_BORDER_COLORS,
  SILENCE_PLAYER_LABEL,
} from './roleStyles';

// Shared engine re-exports for UI / Phase 3
export { buildTendencyBars, valueToBar, valueToDegreeLabel } from '@shared/engine';
export type { TendencyBarEntry } from '@shared/engine';

/** @deprecated Legacy mock UI — use pushOracleSeed in Phase 3 */
export {
  addFreeformSlot,
  addSlotFromCard,
  canActivateCard,
  createSlotId,
  getCardDisplayText,
  pushOracleSlot,
  resetSlotCounter,
} from './legacySlots';

/** @deprecated Legacy 12-card mock UI */
export { ORACLE_CARDS, ORACLE_CARD_MAP } from './oracleCards';

export type {
  CharacterAppearance,
  CharacterRole,
  ChronicleEntry,
  CivilizationStage,
  DivineTitle,
  HiddenState,
  OracleSeed,
  OracleSlot,
  OracleVisualState,
  PlayerChoice,
  ValueAnchor,
  VillagerSpeech,
} from './types';
