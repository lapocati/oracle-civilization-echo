/** Re-export PRD types + UI-only legacy types */
export type {
  ChronicleEntry,
  CivilizationEvent,
  CognitiveOperation,
  DeltaDirection,
  DivineTitle,
  GeneratedEvent,
  HiddenState,
  HiddenStateKey,
  InterpretationScope,
  Layer2Response,
  Layer3Response,
  MemoryTreeNode,
  OracleCategory,
  OracleSeed,
  RecommendCard2,
  RecommendCard3,
  SemanticOrigin,
  TriggerReason,
  ValueAnchor,
  VillagerSpeech,
  WorldStatePanelSnapshot,
} from '@shared/types';

export type {
  CharacterAppearance,
  CharacterRole,
  Dimension,
  GameConfig,
  OracleCardDefinition,
  OracleSlot,
  OracleVisualState,
  PlayerChoice,
} from './uiTypes';

/** @deprecated Mock-only stage labels — use StageLabel from stage.ts */
export type CivilizationStage =
  | 'village'
  | 'settlement'
  | 'town'
  | 'cityState'
  | 'kingdom'
  | 'empire'
  | 'goldenAge'
  | 'ruins';
