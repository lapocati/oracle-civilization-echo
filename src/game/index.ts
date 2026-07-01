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
  getOracleLibrary,
  excludeCategoriesFromWindow,
  createEmptyOracleLibraryState,
  type OracleLibraryState,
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
  generateWorldSnapshot,
  evaluateState,
  generateNarrative,
  generateChronicle,
  resolvePostLayer2,
  fetchSilenceStatusVillagers,
  fetchMythicEchoVillager,
  recommendCards,
  pickOracleFallbackSpeech,
} from './cycleApi';
export {
  computeVillagerCount,
  shouldIncludeSceneGuide,
  pickPerspectivesForRound,
  pickMythicEchoPerspective,
  generatedEventsToCivilization,
  buildCausalChainEntries,
  buildWorldStateSnapshot,
  villagerSpeechesToAppearance,
  padEventsForLayer3,
  isMythicRound,
  isSevereMisread,
  maxInterpretationDrift,
  getFixedPerspectives,
} from './cycleHelpers';
export {
  buildInitialCandidates,
  buildNextCandidates,
  isSilenceChoice,
  isValidCandidateSet,
  hasDistinctCategories,
  hasDistinctTexts,
} from './candidates';
export type { CandidateCard, CandidateCardSource } from './candidates';
export { applySilencePressure, nextConsecutiveSilenceCount } from './silence';
export {
  ROLE_LABELS,
  ROLE_BORDER_COLORS,
  SILENCE_PLAYER_LABEL,
} from './roleStyles';
export { AVATAR_BY_ROLE } from './avatarAssets';

// Shared engine re-exports for UI / Phase 3
export { buildTendencyBars, valueToBar, valueToDegreeLabel } from '@shared/engine';
export type { TendencyBarEntry } from '@shared/engine';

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
