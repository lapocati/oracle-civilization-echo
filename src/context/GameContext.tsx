import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  CausalChainEntry,
  ChronicleEntry,
  CivilizationEvent,
  GeneratedEvent,
  HiddenState,
  Layer2Response,
  OracleSeed,
  WorldMaturity,
  WorldSnapshot,
  WorldStatePanelSnapshot,
} from '@shared/types';
import {
  INITIAL_WORLD_SNAPSHOT_TEXT,
  createInitialWorldMaturity,
} from '@shared/engine/maturity';
import { resolveOraclePolarity } from '@shared/engine/oraclePolarity';
import { isValidFreeOracleInput } from '@shared/engine/oracleInput';
import {
  OPENING_ORACLE_SPEECH,
  buildInitialCandidates,
  buildNextCandidates,
  buildOpeningVillagerSpeeches,
  buildOracleSeed,
  buildWorldStateSnapshot,
  buildCausalChainEntries,
  computeVillagerCount,
  isSevereMisread,
  createEmptyOracleLibraryState,
  createInitialHiddenState,
  evaluateState,
  fetchMythicEchoVillager,
  fetchSilenceStatusVillagers,
  formatChronicleText,
  generateEvent,
  generateNarrative,
  generateWorldSnapshot,
  generatedEventsToCivilization,
  getActiveWindow,
  getFixedPerspectives,
  getInitialPerspectives,
  getOracleLibrary,
  isMythicRound,
  isSilenceChoice,
  nextConsecutiveSilenceCount,
  normalizeOracle,
  ORACLE_TEMPLATE_MAP,
  padEventsForLayer3,
  pickOracleFallbackSpeech,
  pickMythicEchoPerspective,
  pickPerspectivesForRound,
  pushOracleSeed,
  resetSeedCounter,
  shouldIncludeSceneGuide,
  SILENCE_PLAYER_LABEL,
  villagerSpeechesToAppearance,
  type CandidateCard,
  type OracleLibraryState,
  type OracleVisualState,
  type PlayerChoice,
} from '../game';
import {
  getCastingTransitionMs,
} from '../constants/castingTransition';

export type AppScreen = 'title' | 'game';
export type MainView = 'idle' | 'casting';
export type CastingUi = 'closed' | 'opening' | 'open' | 'closing';
export type CyclePhase = 'opening' | 'awaiting_oracle' | 'processing';

export type ChatRole = 'oracle' | 'player';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
  cycleIndex: number;
}

const PROCESSING_MESSAGES = [
  '神谕者正在记录这段历史…',
  '历史正在被书写…',
  '文明在低语，请稍候…',
  '见证者，世界正在回应你。',
  '神谕者在倾听时间的回声…',
] as const;

const FIXED_PERSPECTIVES = getFixedPerspectives();

let chatIdCounter = 0;

function nextChatId(): string {
  chatIdCounter += 1;
  return `chat-${chatIdCounter}`;
}

function pickProcessingMessage(): string {
  const idx = Math.floor(Math.random() * PROCESSING_MESSAGES.length);
  return PROCESSING_MESSAGES[idx] ?? PROCESSING_MESSAGES[0];
}

function buildLayer2Fallback(
  activeWindow: OracleSeed[],
  options?: { currentSeed?: OracleSeed; isSilence?: boolean; roundNumber?: number },
): Layer2Response {
  const oracleIds = activeWindow.map((s) => s.id);
  const isSilence = options?.isSilence === true;
  const roundNumber = options?.roundNumber ?? 1;
  const relatedText = options?.currentSeed?.oracle_text ?? '旧谕';
  const anchor =
    options?.currentSeed?.value_anchor ?? relatedText.slice(0, 6);

  const silenceNarratives = [
    '天空沉寂数日后，长老们召集青年按旧谕轮值田间。继而邻里效仿，添补了荒地的苗，渐渐稳住了一季的收成。',
    '坊间议论神意，有人以为考验，有人以为遗弃。长老仍按旧约分派劳作，互助补种渐成惯例。',
    '祭典前，祭司重读旧谕，青年自愿轮值守田。荒地的苗被补种，一季收成勉强稳住。',
  ];
  const extensionNarratives = [
    `长老们将${anchor}写入村约，壮丁轮值修墙，礼俗由此初成。`,
    `神谕传至村中，众人围绕${anchor}商议，继而效仿落实，协作渐成惯例。`,
    `田埂上，人们按${anchor}的指引分工，添补了未尽的劳作，轮值之习自此确立。`,
    `夜议时，长老宣读新旨，众人领会其意，村规在合力中悄然生长。`,
  ];
  const malignNarratives = [
    `祭典前，长老听岔了${anchor}之谕，只敢象征性献出一捧谷物，众人畏惧拖延，几户人家短期缺粮。`,
    `坊间曲解新谕，各执一词，仅勒令弱者迁往荒坡，村落气氛压抑。`,
    `夜议时，有人穿凿附会新旨，青年畏惧不敢全力执行，礼俗在犹豫中留下局部损耗。`,
  ];
  const extensionSummaries = [
    `${anchor}被写入村约，礼俗初成。`,
    `众人落实${anchor}，协作成惯例。`,
    `按${anchor}分工，轮值之习确立。`,
    `领会新旨，村规悄然生长。`,
  ];
  const malignSummaries = [
    '新谕被畏惧曲解，局部损耗。',
    '曲解新谕，弱者受压。',
    '穿凿附会，执行缩水。',
  ];

  const polarity =
    !isSilence && options?.currentSeed
      ? resolveOraclePolarity(options.currentSeed)
      : 'benign';
  const useMalign = !isSilence && polarity === 'malign';

  const summary = isSilence
    ? '人们开始回头翻找旧的神谕。'
    : useMalign
      ? malignSummaries[roundNumber % malignSummaries.length]!
      : extensionSummaries[roundNumber % extensionSummaries.length]!;
  const narrative = isSilence
    ? silenceNarratives[roundNumber % silenceNarratives.length]!
    : useMalign
      ? malignNarratives[roundNumber % malignNarratives.length]!
      : extensionNarratives[roundNumber % extensionNarratives.length]!;

  return {
    events: [
      {
        eventSummary: summary,
        misinterpretationRationale: isSilence
          ? '无新谕时，旧谕被延伸为互助生产的日常安排。'
          : useMalign
            ? '恶意神谕被畏惧曲解，执行缩水，害处局部可控。'
            : '神谕意图被正确延伸为可执行的日常实践。',
        isMythicEvent: false,
        causal_narrative: narrative,
        interpretation_outcome: useMalign ? 'misread' : 'extension',
        interpretation_drift: 'low',
        relatedOracleIds: oracleIds.slice(0, Math.max(1, oracleIds.length)),
      },
    ],
  };
}

export type StatusPanelView = WorldStatePanelSnapshot & {
  tendencies: { name: string; bar: string; degreeLabel: string; value: number }[];
};

export interface GameContextValue {
  screen: AppScreen;
  mainView: MainView;
  castingUi: CastingUi;
  isCastingVisible: boolean;
  isCastingActive: boolean;
  cyclePhase: CyclePhase;
  roundNumber: number;
  processingMessage: string;
  eventsReady: boolean;
  statusPanelOpen: boolean;
  restartConfirmOpen: boolean;
  activeOracleWindow: OracleSeed[];
  fullOracleHistory: OracleSeed[];
  chronicleEntries: ChronicleEntry[];
  currentChronicleText: string;
  chatLog: ChatMessage[];
  currentEvents: CivilizationEvent[];
  causalNarrativeHistory: string[];
  latestOracleSpeech: string;
  currentVillagers: ReturnType<typeof villagerSpeechesToAppearance>;
  candidateCards: CandidateCard[];
  statusSnapshot: StatusPanelView;
  selectedChoice: PlayerChoice | null;
  freeTextInput: string;
  oracleVisualState: OracleVisualState;
  showDimOverlay: boolean;
  drawerExpanded: boolean;
  startGame: () => void;
  openCasting: () => void;
  closeCasting: () => void;
  selectChoice: (choice: PlayerChoice) => void;
  clearChoiceForFreeInput: () => void;
  setFreeTextInput: (text: string) => void;
  confirmOracleChoice: () => void;
  openStatusPanel: () => void;
  closeStatusPanel: () => void;
  openRestartConfirm: () => void;
  closeRestartConfirm: () => void;
  confirmRestart: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

function emptyStatusSnapshot(): StatusPanelView {
  const maturity = createInitialWorldMaturity(0);
  const hidden = createInitialHiddenState();
  return {
    stage: `${maturity.overall}% · ${maturity.stage}`,
    traitDescriptions: [],
    currentTitle: null,
    recentEvents: [],
    activeOracleWindow: [],
    fullOracleHistory: [],
    fullChronicle: [],
    unlockedPerspectives: getInitialPerspectives(),
    worldSnapshot: null,
    worldMaturity: maturity,
    hiddenState: hidden,
    oracleLibrary: [],
    causalChainEntries: [],
    tendencies: [],
  };
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [screen, setScreen] = useState<AppScreen>('title');
  const [castingUi, setCastingUi] = useState<CastingUi>('closed');
  const [cyclePhase, setCyclePhase] = useState<CyclePhase>('opening');
  const [roundNumber, setRoundNumber] = useState(0);
  const [processingMessage, setProcessingMessage] = useState('');
  const [eventsReady, setEventsReady] = useState(false);
  const [statusPanelOpen, setStatusPanelOpen] = useState(false);
  const [restartConfirmOpen, setRestartConfirmOpen] = useState(false);

  const [hiddenState, setHiddenState] = useState<HiddenState>(() =>
    createInitialHiddenState(),
  );
  const [oracleLibState, setOracleLibState] = useState<OracleLibraryState>(() =>
    createEmptyOracleLibraryState(),
  );
  const [worldSnapshot, setWorldSnapshot] = useState<WorldSnapshot | null>(null);
  const [worldMaturity, setWorldMaturity] = useState<WorldMaturity>(() =>
    createInitialWorldMaturity(0),
  );
  const [causalChainEntries, setCausalChainEntries] = useState<
    CausalChainEntry[]
  >([]);
  const [causalNarrativeHistory, setCausalNarrativeHistory] = useState<
    string[]
  >([]);
  const [lastMythicRound, setLastMythicRound] = useState<number | null>(null);
  const [fullOracleHistory, setFullOracleHistory] = useState<OracleSeed[]>([]);
  const [eventHistory, setEventHistory] = useState<CivilizationEvent[]>([]);
  const [chronicleEntries, setChronicleEntries] = useState<ChronicleEntry[]>(
    [],
  );
  const [currentChronicleText, setCurrentChronicleText] = useState('');
  const [chatLog, setChatLog] = useState<ChatMessage[]>([]);
  const [currentEvents, setCurrentEvents] = useState<CivilizationEvent[]>([]);
  const [latestOracleSpeech, setLatestOracleSpeech] = useState('');
  const [currentVillagers, setCurrentVillagers] = useState<
    ReturnType<typeof villagerSpeechesToAppearance>
  >([]);
  const [candidateCards, setCandidateCards] = useState<CandidateCard[]>(() =>
    buildInitialCandidates(),
  );
  const [statusSnapshot, setStatusSnapshot] = useState<StatusPanelView>(
    emptyStatusSnapshot,
  );
  const [selectedChoice, setSelectedChoice] = useState<PlayerChoice | null>(
    null,
  );
  const [freeTextInput, setFreeTextInput] = useState('');
  const [oracleVisualState, setOracleVisualState] =
    useState<OracleVisualState>('listening');
  const [consecutiveSilenceCount, setConsecutiveSilenceCount] = useState(0);
  const [lastSceneGuideRound, setLastSceneGuideRound] = useState(0);
  const [hadMythicLastRound, setHadMythicLastRound] = useState(false);

  const processingRef = useRef(false);
  const pendingOpeningRef = useRef(false);
  const castingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCastingTimer = useCallback(() => {
    if (castingTimerRef.current) {
      clearTimeout(castingTimerRef.current);
      castingTimerRef.current = null;
    }
  }, []);

  const isCastingVisible = castingUi !== 'closed';
  const isCastingActive = castingUi === 'open';
  const mainView: MainView = isCastingVisible ? 'casting' : 'idle';
  const showDimOverlay = isCastingVisible;
  const drawerExpanded =
    castingUi === 'opening' || castingUi === 'open' || castingUi === 'closing';
  const isProcessing = cyclePhase === 'processing';

  useEffect(() => () => clearCastingTimer(), [clearCastingTimer]);

  const appendChat = useCallback(
    (role: ChatRole, text: string, atCycle: number) => {
      setChatLog((prev) => [
        ...prev,
        { id: nextChatId(), role, text, cycleIndex: atCycle },
      ]);
    },
    [],
  );

  const resetAll = useCallback(() => {
    processingRef.current = false;
    pendingOpeningRef.current = false;
    chatIdCounter = 0;
    resetSeedCounter();
    clearCastingTimer();
    setCastingUi('closed');
    setCyclePhase('opening');
    setRoundNumber(0);
    setProcessingMessage('');
    setEventsReady(false);
    setStatusPanelOpen(false);
    setRestartConfirmOpen(false);
    setHiddenState(createInitialHiddenState());
    setOracleLibState(createEmptyOracleLibraryState());
    setWorldSnapshot(null);
    setWorldMaturity(createInitialWorldMaturity(0));
    setCausalChainEntries([]);
    setCausalNarrativeHistory([]);
    setLastMythicRound(null);
    setFullOracleHistory([]);
    setEventHistory([]);
    setChronicleEntries([]);
    setCurrentChronicleText('');
    setChatLog([]);
    setCurrentEvents([]);
    setLatestOracleSpeech('');
    setCurrentVillagers([]);
    setCandidateCards(buildInitialCandidates());
    setStatusSnapshot(emptyStatusSnapshot());
    setSelectedChoice(null);
    setFreeTextInput('');
    setOracleVisualState('listening');
    setConsecutiveSilenceCount(0);
    setLastSceneGuideRound(0);
    setHadMythicLastRound(false);
  }, [clearCastingTimer]);

  const beginCloseCasting = useCallback(
    (options?: { onStart?: () => void }) => {
      if (castingUi !== 'open') return;
      const transitionMs = getCastingTransitionMs();
      setCastingUi('closing');
      options?.onStart?.();
      clearCastingTimer();
      if (transitionMs <= 0) {
        setCastingUi('closed');
        setSelectedChoice(null);
        setFreeTextInput('');
        setOracleVisualState('idle');
        return;
      }
      castingTimerRef.current = setTimeout(() => {
        castingTimerRef.current = null;
        setCastingUi('closed');
        setSelectedChoice(null);
        setFreeTextInput('');
        setOracleVisualState('idle');
      }, transitionMs);
    },
    [castingUi, clearCastingTimer],
  );

  const syncStatusSnapshot = useCallback(
    (input: {
      hidden: HiddenState;
      snapshot: WorldSnapshot | null;
      maturity: WorldMaturity;
      history: CivilizationEvent[];
      libState: OracleLibraryState;
      oracleHist: OracleSeed[];
      chronicle: ChronicleEntry[];
      chain: CausalChainEntry[];
    }) => {
      const snap = buildWorldStateSnapshot({
        hiddenState: input.hidden,
        worldSnapshot: input.snapshot,
        worldMaturity: input.maturity,
        eventHistory: input.history,
        activeOracleWindow: getActiveWindow(input.libState),
        oracleLibrary: getOracleLibrary(input.libState),
        fullOracleHistory: input.oracleHist,
        fullChronicle: input.chronicle,
        causalChainEntries: input.chain,
      });
      setStatusSnapshot({ ...snap, tendencies: snap.tendencies });
    },
    [],
  );

  const runOpening = useCallback(() => {
    const villagers = buildOpeningVillagerSpeeches();
    const maturity = createInitialWorldMaturity(0);
    const hidden = createInitialHiddenState();
    const openingSnapshot: WorldSnapshot = {
      id: 'ws-opening',
      text: INITIAL_WORLD_SNAPSHOT_TEXT,
      basedOnEventIds: [],
      round: 0,
    };

    setCurrentVillagers(villagerSpeechesToAppearance(villagers, 0));
    setLatestOracleSpeech(OPENING_ORACLE_SPEECH);
    setOracleVisualState('speaking');
    setWorldSnapshot(openingSnapshot);
    setWorldMaturity(maturity);
    setHiddenState(hidden);
    appendChat('oracle', OPENING_ORACLE_SPEECH, 0);
    syncStatusSnapshot({
      hidden,
      snapshot: openingSnapshot,
      maturity,
      history: [],
      libState: createEmptyOracleLibraryState(),
      oracleHist: [],
      chronicle: [],
      chain: [],
    });
    setCyclePhase('awaiting_oracle');
  }, [appendChat, syncStatusSnapshot]);

  const startGame = useCallback(() => {
    resetAll();
    setScreen('game');
    pendingOpeningRef.current = true;
  }, [resetAll]);

  useEffect(() => {
    if (screen === 'game' && pendingOpeningRef.current) {
      pendingOpeningRef.current = false;
      runOpening();
    }
  }, [screen, runOpening]);

  const openCasting = useCallback(() => {
    if (isProcessing || cyclePhase !== 'awaiting_oracle' || castingUi !== 'closed') {
      return;
    }
    setSelectedChoice(null);
    setFreeTextInput('');
    setOracleVisualState('idle');

    const transitionMs = getCastingTransitionMs();
    clearCastingTimer();
    setCastingUi('opening');
    if (transitionMs <= 0) {
      setCastingUi('open');
      return;
    }
    castingTimerRef.current = setTimeout(() => {
      castingTimerRef.current = null;
      setCastingUi('open');
    }, transitionMs);
  }, [isProcessing, cyclePhase, castingUi, clearCastingTimer]);

  const closeCasting = useCallback(() => {
    beginCloseCasting();
  }, [beginCloseCasting]);

  const selectChoice = useCallback((choice: PlayerChoice) => {
    setSelectedChoice(choice);
    setFreeTextInput('');
  }, []);

  const clearChoiceForFreeInput = useCallback(() => {
    setSelectedChoice(null);
  }, []);

  const handleFreeTextInput = useCallback((text: string) => {
    setFreeTextInput(text);
    if (text.trim()) {
      setSelectedChoice(null);
    }
  }, []);

  const finishRound = useCallback(
    async (input: {
      nextRound: number;
      latestCausalNarrative: string;
      mythicRelease: boolean;
      wasSilence: boolean;
      layer2Events: GeneratedEvent[];
      libState: OracleLibraryState;
      snapshotText: string;
    }) => {
      const activeWindow = getActiveWindow(input.libState);
      let nextCards = candidateCards;
      try {
        nextCards = await buildNextCandidates({
          activeWindow,
          worldSnapshotText: input.snapshotText,
          latestCausalNarrative: input.latestCausalNarrative,
        });
      } catch {
        nextCards = buildInitialCandidates();
      }
      setCandidateCards(nextCards);
      setRoundNumber(input.nextRound);
      setConsecutiveSilenceCount((c) =>
        nextConsecutiveSilenceCount(c, input.wasSilence),
      );
      setHadMythicLastRound(input.mythicRelease);
      setCyclePhase('awaiting_oracle');
      setEventsReady(false);
      setProcessingMessage('');
      setOracleVisualState('idle');
      processingRef.current = false;

      if (input.mythicRelease) {
        const perspective = pickMythicEchoPerspective(FIXED_PERSPECTIVES, []);
        try {
          const { speech } = await fetchMythicEchoVillager({
            events: padEventsForLayer3(input.layer2Events),
            perspective,
            unlockedPerspectives: [...FIXED_PERSPECTIVES],
            worldSnapshotText: input.snapshotText,
          });
          setCurrentVillagers(
            villagerSpeechesToAppearance([speech], input.nextRound),
          );
        } catch {
          setCurrentVillagers(
            villagerSpeechesToAppearance(
              [
                {
                  id: `mythic-fb-${Date.now()}`,
                  text: '有些变化来得太快，快到来不及记住昨天。',
                  perspective,
                  triggeredAt: Date.now(),
                  triggerReason: '神话化回声',
                },
              ],
              input.nextRound,
            ),
          );
        }
      }
    },
    [candidateCards],
  );

  const runPostLayer2Pipeline = useCallback(
    async (input: {
      nextRound: number;
      layer2: Layer2Response;
      libState: OracleLibraryState;
      wasSilence: boolean;
      currentSeed?: OracleSeed;
      oracleHist: OracleSeed[];
      prevChronicle: ChronicleEntry[];
      prevEventHistory: CivilizationEvent[];
      prevChain: CausalChainEntry[];
      prevSnapshot: WorldSnapshot | null;
      prevMaturity: WorldMaturity;
      prevHidden: HiddenState;
    }) => {
      const events = generatedEventsToCivilization(input.layer2.events);
      const newChainEntries = buildCausalChainEntries(
        input.layer2.events,
        events,
        input.nextRound,
      );
      const nextChain = [...input.prevChain, ...newChainEntries];
      const nextHistory = [...input.prevEventHistory, ...events];
      const narratives = input.layer2.events.map((e) => e.causal_narrative);

      setCurrentEvents(events);
      setEventHistory(nextHistory);
      setCausalChainEntries(nextChain);
      setCausalNarrativeHistory((prev) => [...prev, ...narratives]);
      setEventsReady(true);

      const mythicRelease = isMythicRound(input.layer2.events);
      if (mythicRelease) {
        setLastMythicRound(input.nextRound);
      }

      const activeWindow = getActiveWindow(input.libState);
      let nextSnapshot: WorldSnapshot;
      try {
        nextSnapshot = await generateWorldSnapshot({
          previousSnapshotText: input.prevSnapshot?.text ?? null,
          activeOracleWindow: activeWindow,
          events: input.layer2.events,
          causalChain: nextChain,
          roundNumber: input.nextRound,
          eventIds: events.map((e) => e.id),
        });
      } catch {
        nextSnapshot = {
          id: `ws-fb-${Date.now()}`,
          text:
            input.prevSnapshot?.text ??
            `${INITIAL_WORLD_SNAPSHOT_TEXT}。${narratives[0] ?? ''}`,
          basedOnEventIds: events.map((e) => e.id),
          round: input.nextRound,
        };
      }
      setWorldSnapshot(nextSnapshot);

      const includeSceneGuide = shouldIncludeSceneGuide(
        input.nextRound,
        lastSceneGuideRound,
        hadMythicLastRound,
      );

      let evalResult;
      try {
        evalResult = await evaluateState({
          worldSnapshotText: nextSnapshot.text,
          events: input.layer2.events,
          previousHiddenState: input.prevHidden,
          previousMaturity: input.prevMaturity,
          roundNumber: input.nextRound,
          isSilenceRound: input.wasSilence,
        });
      } catch {
        evalResult = {
          hiddenState: input.prevHidden,
          worldMaturity: input.prevMaturity,
        };
      }

      const maturityStageChanged =
        evalResult.worldMaturity.stage !== input.prevMaturity.stage;
      const villagerCount = computeVillagerCount(input.layer2.events, {
        maturityStageChanged,
      });
      const perspectives = pickPerspectivesForRound(
        FIXED_PERSPECTIVES,
        villagerCount,
      );
      const paddedEvents = padEventsForLayer3(input.layer2.events);

      const severeMisread = isSevereMisread(input.layer2.events);
      let layer3;
      try {
        layer3 = await generateNarrative({
          currentOracleSeed: input.currentSeed,
          events: paddedEvents,
          roundNumber: input.nextRound,
          unlockedPerspectives: [...FIXED_PERSPECTIVES],
          worldSnapshotText: nextSnapshot.text,
          causalNarrative: narratives[0],
          flags: {
            villagerCount,
            perspectives,
            isMythicRelease: mythicRelease,
            includeSceneGuide,
            isSilenceRound: input.wasSilence,
            consecutiveSilenceCount: input.wasSilence
              ? consecutiveSilenceCount + 1
              : consecutiveSilenceCount,
            maturityStageChanged,
            previousMaturityStage: input.prevMaturity.stage,
            newMaturityStage: evalResult.worldMaturity.stage,
            currentMaturityStage: evalResult.worldMaturity.stage,
            severeMisread,
          },
        });
      } catch {
        layer3 = {
          villagerSpeeches: perspectives.slice(0, villagerCount).map((p, i) => ({
            id: `v-fb-${i}`,
            text: '变化来得比预想更快。',
            perspective: p,
            triggeredAt: Date.now(),
            triggerReason: '事件反应' as const,
          })),
          chronicle: {
            id: `c-fb-${Date.now()}`,
            text: input.wasSilence
              ? formatChronicleText(input.nextRound, '天空沉寂，旧谕被重新解读。')
              : formatChronicleText(input.nextRound, '世界在神谕下悄然偏移。'),
            relatedEventId: events[0]?.id ?? '',
            timestamp: Date.now(),
          },
          oracleSpeech: pickOracleFallbackSpeech(),
          traitDescriptions: [],
        };
      }

      const nextChronicle = [...input.prevChronicle, layer3.chronicle];
      setCurrentVillagers(
        villagerSpeechesToAppearance(layer3.villagerSpeeches, input.nextRound),
      );
      setCurrentChronicleText(layer3.chronicle.text);
      setChronicleEntries(nextChronicle);
      setLatestOracleSpeech(layer3.oracleSpeech);
      setOracleVisualState('speaking');
      appendChat('oracle', layer3.oracleSpeech, input.nextRound);
      setHiddenState(evalResult.hiddenState);
      setWorldMaturity(evalResult.worldMaturity);

      if (includeSceneGuide) {
        setLastSceneGuideRound(input.nextRound);
      }

      syncStatusSnapshot({
        hidden: evalResult.hiddenState,
        snapshot: nextSnapshot,
        maturity: evalResult.worldMaturity,
        history: nextHistory,
        libState: input.libState,
        oracleHist: input.oracleHist,
        chronicle: nextChronicle,
        chain: nextChain,
      });

      await finishRound({
        nextRound: input.nextRound,
        latestCausalNarrative: narratives[0] ?? '',
        mythicRelease,
        wasSilence: input.wasSilence,
        layer2Events: input.layer2.events,
        libState: input.libState,
        snapshotText: nextSnapshot.text,
      });
    },
    [
      appendChat,
      consecutiveSilenceCount,
      finishRound,
      hadMythicLastRound,
      lastSceneGuideRound,
      syncStatusSnapshot,
    ],
  );

  const runSilenceRound = useCallback(async () => {
    if (processingRef.current) return;
    processingRef.current = true;
    const nextRound = roundNumber + 1;
    const activeWindow = getActiveWindow(oracleLibState);

    setCyclePhase('processing');
    setProcessingMessage(pickProcessingMessage());
    setEventsReady(false);

    try {
      const statusResult = await fetchSilenceStatusVillagers({
        unlockedPerspectives: [...FIXED_PERSPECTIVES],
        consecutiveSilenceCount: consecutiveSilenceCount + 1,
      });
      setCurrentVillagers(
        villagerSpeechesToAppearance(statusResult.speeches, nextRound),
      );
    } catch {
      /* keep prior villagers on failure */
    }

    let layer2: Layer2Response;
    try {
      layer2 = await generateEvent({
        activeOracleWindow: activeWindow,
        oracleLibrary: getOracleLibrary(oracleLibState),
        causalChain: causalChainEntries,
        lastMythicRound,
        recentEventSummaries: eventHistory.slice(-6).map((e) => e.summary),
        roundNumber: nextRound,
        isSilenceRound: true,
        maturityStage: worldMaturity.stage,
        maturityOverall: worldMaturity.overall,
      });
    } catch {
      layer2 = buildLayer2Fallback(activeWindow, { isSilence: true, roundNumber: nextRound });
    }

    await runPostLayer2Pipeline({
      nextRound,
      layer2,
      libState: oracleLibState,
      wasSilence: true,
      oracleHist: fullOracleHistory,
      prevChronicle: chronicleEntries,
      prevEventHistory: eventHistory,
      prevChain: causalChainEntries,
      prevSnapshot: worldSnapshot,
      prevMaturity: worldMaturity,
      prevHidden: hiddenState,
    });
  }, [
    roundNumber,
    oracleLibState,
    consecutiveSilenceCount,
    causalChainEntries,
    lastMythicRound,
    eventHistory,
    fullOracleHistory,
    chronicleEntries,
    worldSnapshot,
    worldMaturity,
    hiddenState,
    runPostLayer2Pipeline,
  ]);

  const runOracleRound = useCallback(
    async (playerText: string, semanticOrigin: 'preset' | 'freeform') => {
      if (processingRef.current) return;
      processingRef.current = true;
      const nextRound = roundNumber + 1;

      setCyclePhase('processing');
      setProcessingMessage(pickProcessingMessage());
      setEventsReady(false);

      let currentSeed: OracleSeed;
      if (semanticOrigin === 'preset') {
        const template = Object.values(ORACLE_TEMPLATE_MAP).find(
          (t) => t.oracle_text === playerText,
        );
        currentSeed = template
          ? buildOracleSeed(template, 'preset')
          : await normalizeOracle(playerText, semanticOrigin);
      } else {
        currentSeed = await normalizeOracle(playerText, semanticOrigin);
      }

      const nextLibState = pushOracleSeed(oracleLibState, currentSeed);
      const nextOracleHist = [...fullOracleHistory, currentSeed];
      setOracleLibState(nextLibState);
      setFullOracleHistory(nextOracleHist);

      const activeWindow = getActiveWindow(nextLibState);
      let layer2: Layer2Response;
      try {
        layer2 = await generateEvent({
          activeOracleWindow: activeWindow,
          oracleLibrary: getOracleLibrary(nextLibState),
          causalChain: causalChainEntries,
          lastMythicRound,
          recentEventSummaries: eventHistory.slice(-6).map((e) => e.summary),
          currentOracleSeed: currentSeed,
          roundNumber: nextRound,
          isSilenceRound: false,
          maturityStage: worldMaturity.stage,
          maturityOverall: worldMaturity.overall,
        });
      } catch {
        layer2 = buildLayer2Fallback(activeWindow, { currentSeed, roundNumber: nextRound });
      }

      await runPostLayer2Pipeline({
        nextRound,
        layer2,
        libState: nextLibState,
        wasSilence: false,
        currentSeed,
        oracleHist: nextOracleHist,
        prevChronicle: chronicleEntries,
        prevEventHistory: eventHistory,
        prevChain: causalChainEntries,
        prevSnapshot: worldSnapshot,
        prevMaturity: worldMaturity,
        prevHidden: hiddenState,
      });
    },
    [
      roundNumber,
      oracleLibState,
      fullOracleHistory,
      causalChainEntries,
      lastMythicRound,
      eventHistory,
      chronicleEntries,
      worldSnapshot,
      worldMaturity,
      hiddenState,
      runPostLayer2Pipeline,
    ],
  );

  const confirmOracleChoice = useCallback(() => {
    if (
      cyclePhase !== 'awaiting_oracle' ||
      processingRef.current ||
      castingUi !== 'open'
    ) {
      return;
    }

    const trimmedFree = freeTextInput.trim();
    const hasFreeText = trimmedFree.length > 0;

    if (!selectedChoice && !hasFreeText) return;

    if (hasFreeText && !isValidFreeOracleInput(trimmedFree)) return;

    if (selectedChoice && isSilenceChoice(selectedChoice)) {
      appendChat('player', SILENCE_PLAYER_LABEL, roundNumber);
      setOracleVisualState('mute');
      setSelectedChoice(null);
      setFreeTextInput('');
      beginCloseCasting({ onStart: () => void runSilenceRound() });
      return;
    }

    let playerText: string;
    let semanticOrigin: 'preset' | 'freeform' = 'freeform';

    if (hasFreeText) {
      playerText = trimmedFree;
    } else if (selectedChoice) {
      const card = candidateCards.find((c) => c.id === selectedChoice);
      playerText = card?.displayText ?? selectedChoice;
      semanticOrigin = card?.source === 'template' ? 'preset' : 'freeform';
    } else {
      return;
    }

    appendChat('player', playerText, roundNumber);
    setSelectedChoice(null);
    setFreeTextInput('');
    beginCloseCasting({
      onStart: () => void runOracleRound(playerText, semanticOrigin),
    });
  }, [
    cyclePhase,
    castingUi,
    freeTextInput,
    selectedChoice,
    roundNumber,
    candidateCards,
    appendChat,
    beginCloseCasting,
    runSilenceRound,
    runOracleRound,
  ]);

  const openStatusPanel = useCallback(() => setStatusPanelOpen(true), []);
  const closeStatusPanel = useCallback(() => setStatusPanelOpen(false), []);
  const openRestartConfirm = useCallback(() => setRestartConfirmOpen(true), []);
  const closeRestartConfirm = useCallback(() => setRestartConfirmOpen(false), []);

  const confirmRestart = useCallback(() => {
    resetAll();
    setScreen('title');
    setRestartConfirmOpen(false);
  }, [resetAll]);

  const value = useMemo<GameContextValue>(
    () => ({
      screen,
      mainView,
      castingUi,
      isCastingVisible,
      isCastingActive,
      cyclePhase,
      roundNumber,
      processingMessage,
      eventsReady,
      statusPanelOpen,
      restartConfirmOpen,
      activeOracleWindow: getActiveWindow(oracleLibState),
      fullOracleHistory,
      chronicleEntries,
      currentChronicleText,
      chatLog,
      currentEvents,
      causalNarrativeHistory,
      latestOracleSpeech,
      currentVillagers,
      candidateCards,
      statusSnapshot,
      selectedChoice,
      freeTextInput,
      oracleVisualState,
      showDimOverlay,
      drawerExpanded,
      startGame,
      openCasting,
      closeCasting,
      selectChoice,
      clearChoiceForFreeInput,
      setFreeTextInput: handleFreeTextInput,
      confirmOracleChoice,
      openStatusPanel,
      closeStatusPanel,
      openRestartConfirm,
      closeRestartConfirm,
      confirmRestart,
    }),
    [
      screen,
      mainView,
      castingUi,
      isCastingVisible,
      isCastingActive,
      cyclePhase,
      roundNumber,
      processingMessage,
      eventsReady,
      statusPanelOpen,
      restartConfirmOpen,
      oracleLibState,
      fullOracleHistory,
      chronicleEntries,
      currentChronicleText,
      chatLog,
      currentEvents,
      causalNarrativeHistory,
      latestOracleSpeech,
      currentVillagers,
      candidateCards,
      statusSnapshot,
      selectedChoice,
      freeTextInput,
      oracleVisualState,
      showDimOverlay,
      drawerExpanded,
      startGame,
      openCasting,
      closeCasting,
      selectChoice,
      clearChoiceForFreeInput,
      handleFreeTextInput,
      confirmOracleChoice,
      openStatusPanel,
      closeStatusPanel,
      openRestartConfirm,
      closeRestartConfirm,
      confirmRestart,
    ],
  );

  return (
    <GameContext.Provider value={value}>{children}</GameContext.Provider>
  );
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGame must be used within GameProvider');
  }
  return ctx;
}
