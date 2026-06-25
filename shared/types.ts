/** PRD §六 + Phase 1 API extensions */

export type OracleCategory =
  | '生死观'
  | '秩序观'
  | '真理观'
  | '幸福观'
  | '权力观'
  | '时间观'
  | '美与超越'
  | '苦难观';

export type SemanticOrigin = 'freeform' | 'preset';

export type InterpretationScope = 'worldview' | 'behavior' | 'institution';

export type CognitiveOperation =
  | 'amplify'
  | 'suppress'
  | 'reframe'
  | 'sanctify'
  | 'question';

export type ValueAnchor =
  | '自由'
  | '秩序'
  | '信仰'
  | '生命价值'
  | '集体主义'
  | '好奇心'
  | '战争倾向'
  | '传统性';

export type HiddenStateKey = ValueAnchor | 'drift_pressure';

export type DeltaDirection = '↑' | '↓' | '→';

export type TriggerReason =
  | '首轮开场'
  | '事件反应'
  | '极端状态'
  | '高误解追加'
  | '神话化回声'
  | '沉默状态';

export interface HiddenState {
  自由: number;
  秩序: number;
  信仰: number;
  生命价值: number;
  集体主义: number;
  好奇心: number;
  战争倾向: number;
  传统性: number;
  drift_pressure: number;
}

export interface OracleSeed {
  id: string;
  oracle_text: string;
  category: OracleCategory;
  intensity: number;
  semantic_origin: SemanticOrigin;
  interpretation_scope: InterpretationScope;
  cognitive_operation: CognitiveOperation;
  value_anchor: ValueAnchor;
  createdAt: number;
  isActive: boolean;
}

export interface MemoryTreeNode {
  seedId: string;
  nodeText: string;
  isExplanationBridge: boolean;
  /** 沉默轮标记节点（非 OracleSeed） */
  isSilenceMarker?: boolean;
}

export interface GeneratedEvent {
  eventSummary: string;
  misinterpretationRationale: string;
  memoryTreeNodes: MemoryTreeNode[];
  isMythicEvent: boolean;
}

export interface Layer2Response {
  events: [GeneratedEvent, GeneratedEvent];
  delta: Partial<Record<HiddenStateKey, DeltaDirection>>;
  interpretation_drift: number;
  isMythicRelease: boolean;
}

export interface CivilizationEvent {
  id: string;
  summary: string;
  timestamp: number;
  causalChain: string[];
  memoryTreeNodes: MemoryTreeNode[];
  isMythicEvent: boolean;
}

export interface VillagerSpeech {
  id: string;
  text: string;
  perspective: string;
  triggeredAt: number;
  triggerReason: TriggerReason;
}

export interface ChronicleEntry {
  id: string;
  text: string;
  relatedEventId: string;
  timestamp: number;
}

export interface DivineTitle {
  title: string;
  awardedAt: number;
  rationale: string;
}

export interface WorldStatePanelSnapshot {
  stage: string;
  traitDescriptions: string[];
  currentTitle: DivineTitle | null;
  recentEvents: string[];
  activeOracleWindow: OracleSeed[];
  fullOracleHistory: OracleSeed[];
  fullChronicle: ChronicleEntry[];
  unlockedPerspectives: string[];
}

export interface Layer3Response {
  villagerSpeeches: VillagerSpeech[];
  chronicle: ChronicleEntry;
  oracleSpeech: string;
  traitDescriptions: string[];
}

export interface RecommendCard2 {
  recommended_oracle: string;
  seed_oracle_id: string;
  relation: 'deepen' | 'revise' | 'generalize';
  rationale: string;
  category: OracleCategory;
}

export interface RecommendCard3 {
  recommended_oracle: string;
  responds_to: string;
  stance: 'reinforce' | 'counterbalance';
  rationale: string;
  category: OracleCategory;
}

export interface RecommendCardsResponse {
  card2: RecommendCard2;
  card3: RecommendCard3;
}

/** API request bodies */

export interface NormalizeRequest {
  playerInput: string;
  semanticOrigin?: SemanticOrigin;
}

export interface GenerateEventRequest {
  hiddenState: HiddenState;
  activeOracleWindow: OracleSeed[];
  currentOracleSeed?: OracleSeed;
  roundNumber: number;
  isSilenceRound?: boolean;
}

export interface Layer3Flags {
  villagerCount: number;
  perspectives: string[];
  isMythicRelease: boolean;
  includeSceneGuide: boolean;
  isSilenceRound?: boolean;
  consecutiveSilenceCount?: number;
  includeMythicEcho?: boolean;
  mythicEchoPerspective?: string;
  stageChanged?: boolean;
  previousStage?: string;
  newStage?: string;
  titleRationale?: string;
}

export interface GenerateNarrativeRequest {
  currentOracleSeed?: OracleSeed;
  events: [GeneratedEvent, GeneratedEvent];
  hiddenState: HiddenState;
  roundNumber: number;
  unlockedPerspectives: string[];
  traitDescriptions?: string[];
  flags: Layer3Flags;
}

export interface SilenceStatusVillagersRequest {
  unlockedPerspectives: string[];
  consecutiveSilenceCount: number;
}

export interface RecommendCardsRequest {
  activeOracleWindow: OracleSeed[];
  traitDescriptions: string[];
  latestEventSummary: string;
  excludeCategories: OracleCategory[];
}

export interface ApiErrorResponse {
  ok: false;
  fallback: true;
  oracleSpeech: string;
  message?: string;
}

export interface ApiSuccessResponse<T> {
  ok: true;
  data: T;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
