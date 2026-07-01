/** PRD v8.0 + legacy API extensions (deprecated fields retained for migration) */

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

export type OracleWeight = 1.0 | 0.5 | 0.2;

export type InterpretationDrift = 'low' | 'mid' | 'high' | 'mythic';

/** extension=正确领会并渐进落实；misread=偏离神谕本意 */
export type InterpretationOutcome = 'extension' | 'misread';

/** 神谕对村民福祉的倾向：benign=建设/赐福，malign=破坏/压制，neutral=模糊或双向 */
export type OraclePolarity = 'benign' | 'malign' | 'neutral';

export type MaturityStage = '萌芽' | '成长' | '繁荣' | '神话';

export type MaturityDimension =
  | '政治秩序'
  | '经济生产'
  | '文化信仰'
  | '社会凝聚'
  | '对外探索';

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
  /**
   * @deprecated v8.0 — removed from main evaluation loop; retained for migration.
   * Prefer evaluating hidden state via LLM after world snapshot.
   */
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
  /** 神谕极性；旧存档缺失时由 inferOraclePolarity 回填 */
  polarity?: OraclePolarity;
  createdAt: number;
  /** Active slot weight 1.0; library entries use 0.5 / 0.2 */
  weight?: OracleWeight;
  /** True when seed occupies an active slot (capacity 4) */
  isInActiveSlot?: boolean;
  /** @deprecated v8.0 — use isInActiveSlot */
  isActive?: boolean;
}

export interface CausalChainEntry {
  id: string;
  chainText: string;
  relatedOracleIds: string[];
  relatedEventIds: string[];
  createdAtRound: number;
  interpretation_outcome?: InterpretationOutcome;
}

export interface WorldSnapshot {
  id: string;
  text: string;
  basedOnEventIds: string[];
  round: number;
}

export interface WorldMaturityDimensions {
  政治秩序: number;
  经济生产: number;
  文化信仰: number;
  社会凝聚: number;
  对外探索: number;
}

export interface WorldMaturity {
  overall: number;
  dimensions: WorldMaturityDimensions;
  stage: MaturityStage;
  round: number;
}

/** @deprecated v8.0 — replaced by causal_narrative flow */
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
  isMythicEvent: boolean;
  /** v8.0 causal story shown in WorldPanel (≤150 chars) */
  causal_narrative: string;
  /** v8.0 four-band misinterpretation intensity */
  interpretation_drift: InterpretationDrift;
  /** extension=延伸落实；misread=误解 */
  interpretation_outcome: InterpretationOutcome;
  relatedOracleIds: string[];
  /**
   * @deprecated v8.0 — replaced by causal_narrative; retained for migration.
   */
  memoryTreeNodes?: MemoryTreeNode[];
}

export interface Layer2Response {
  /** Default 1 event; up to 2 when oracle conflict is explicit */
  events: GeneratedEvent[];
  /** @deprecated v8.0 — hidden state deltas removed from Layer2 */
  delta?: Partial<Record<HiddenStateKey, DeltaDirection>>;
  /** @deprecated v8.0 — use events[].interpretation_drift */
  interpretation_drift?: number;
  /** @deprecated v8.0 — use events[].isMythicEvent */
  isMythicRelease?: boolean;
}

export interface CivilizationEvent {
  id: string;
  summary: string;
  timestamp: number;
  isMythicEvent: boolean;
  /** v8.0 */
  causal_narrative?: string;
  interpretation_drift?: InterpretationDrift;
  interpretation_outcome?: InterpretationOutcome;
  relatedOracleIds?: string[];
  /** @deprecated v8.0 — use causal_narrative / misinterpretationRationale */
  causalChain: string[];
  /** @deprecated v8.0 — replaced by causal_narrative */
  memoryTreeNodes: MemoryTreeNode[];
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

/** @deprecated v8.0 — divine titles removed */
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
  /** v8.0 world portrait */
  worldSnapshot?: WorldSnapshot | null;
  /** v8.0 maturity gauge */
  worldMaturity?: WorldMaturity;
  hiddenState?: HiddenState;
  oracleLibrary?: OracleSeed[];
  causalChainEntries?: CausalChainEntry[];
}

export interface Layer3Response {
  villagerSpeeches: VillagerSpeech[];
  chronicle: ChronicleEntry;
  oracleSpeech: string;
  /** @deprecated v8.0 — civilization traits removed */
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
  /** @deprecated v8.0 — no longer drives event generation */
  hiddenState?: HiddenState;
  activeOracleWindow: OracleSeed[];
  currentOracleSeed?: OracleSeed;
  roundNumber: number;
  isSilenceRound?: boolean;
  oracleLibrary?: OracleSeed[];
  causalChain?: CausalChainEntry[];
  lastMythicRound?: number | null;
  /** Recent civilization event summaries for continuity */
  recentEventSummaries?: string[];
  maturityStage?: MaturityStage;
  maturityOverall?: number;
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
  maturityStageChanged?: boolean;
  previousMaturityStage?: MaturityStage;
  newMaturityStage?: MaturityStage;
  currentMaturityStage?: MaturityStage;
  severeMisread?: boolean;
  /** @deprecated v8.0 */
  stageChanged?: boolean;
  /** @deprecated v8.0 */
  previousStage?: string;
  /** @deprecated v8.0 */
  newStage?: string;
  /** @deprecated v8.0 */
  titleRationale?: string;
}

export interface GenerateNarrativeRequest {
  currentOracleSeed?: OracleSeed;
  events: [GeneratedEvent, GeneratedEvent];
  /** @deprecated v8.0 — no longer used for trait generation */
  hiddenState?: HiddenState;
  roundNumber: number;
  unlockedPerspectives: string[];
  traitDescriptions?: string[];
  flags: Layer3Flags;
  /** v8.0 */
  worldSnapshotText?: string;
  causalNarrative?: string;
  /** Pre-generated chronicle suffix (skips chronicle LLM call). */
  pregeneratedChronicle?: {
    suffix: string;
    relatedEventIndex?: number;
  };
}

export interface GenerateChronicleRequest {
  events: [GeneratedEvent, GeneratedEvent];
  roundNumber: number;
  isSilenceRound?: boolean;
}

export interface ChronicleSuffixResponse {
  suffix: string;
  relatedEventIndex: number;
}

export interface ResolvePostLayer2Request {
  previousSnapshotText?: string | null;
  activeOracleWindow: OracleSeed[];
  events: GeneratedEvent[];
  causalChain?: CausalChainEntry[];
  roundNumber: number;
  eventIds: string[];
  isSilenceRound?: boolean;
  consecutiveSilenceCount?: number;
  isMythicRelease: boolean;
  includeSceneGuide: boolean;
  currentOracleSeed?: OracleSeed;
  previousHiddenState?: HiddenState;
  previousMaturity: WorldMaturity;
  unlockedPerspectives: string[];
  latestCausalNarrative: string;
  recommendExcludeCategories: OracleCategory[];
}

export interface ResolvePostLayer2Response {
  snapshot: WorldSnapshot;
  evalResult: EvaluateStateResponse;
  layer3: Layer3Response;
  recommend: RecommendCardsResponse;
}

export interface SilenceStatusVillagersRequest {
  unlockedPerspectives: string[];
  consecutiveSilenceCount: number;
}

export interface RecommendCardsRequest {
  activeOracleWindow: OracleSeed[];
  /** @deprecated v8.0 — use worldSnapshotText */
  traitDescriptions?: string[];
  /** @deprecated v8.0 — use latestCausalNarrative */
  latestEventSummary?: string;
  excludeCategories: OracleCategory[];
  /** v8.0 */
  worldSnapshotText?: string;
  latestCausalNarrative?: string;
}

export interface GenerateWorldSnapshotRequest {
  previousSnapshotText?: string | null;
  activeOracleWindow: OracleSeed[];
  events: GeneratedEvent[];
  causalChain?: CausalChainEntry[];
  roundNumber: number;
  eventIds: string[];
}

export interface EvaluateStateRequest {
  worldSnapshotText: string;
  events: GeneratedEvent[];
  previousHiddenState?: HiddenState;
  previousMaturity?: WorldMaturity;
  roundNumber: number;
  isSilenceRound?: boolean;
}

export interface EvaluateStateResponse {
  hiddenState: HiddenState;
  worldMaturity: WorldMaturity;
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
