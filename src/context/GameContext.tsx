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
  ChronicleEntry,
  CivilizationEvent,
  DivineTitle,
  GeneratedEvent,
  HiddenState,
  MemoryTreeNode,
  OracleSeed,
  WorldStatePanelSnapshot,
} from '@shared/types';
import { getDefaultTraitsForDimensions } from '@shared/traitVocab';
import { buildPlaceholderMemoryTree } from '@shared/memoryTreeFallback';
import {
  OPENING_ORACLE_SPEECH,
  applySilencePressure,
  buildInitialCandidates,
  buildNextCandidates,
  buildOpeningVillagerSpeeches,
  buildOracleSeed,
  buildWorldStateSnapshot,
  computePreRoundPressure,
  computeVillagerCount,
  computeDivineTitle,
  createInitialHiddenState,
  createInitialStageState,
  evaluateStageTransition,
  fetchMythicEchoVillager,
  fetchSilenceStatusVillagers,
  generateEvent,
  generateNarrative,
  generatedEventsToCivilization,
  getActiveWindow,
  getInitialPerspectives,
  isSilenceChoice,
  nextConsecutiveSilenceCount,
  normalizeOracle,
  ORACLE_TEMPLATE_MAP,
  pickOracleFallbackSpeech,
  pickMythicEchoPerspective,
  pickPerspectivesForRound,
  processLayer2Result,
  pushOracleSeed,
  resetSeedCounter,
  resolveValueAnchorForLayer2,
  shouldIncludeSceneGuide,
  SILENCE_PLAYER_LABEL,
  unlockPerspectivesForStage,
  villagerSpeechesToAppearance,
  type CandidateCard,
  type OracleVisualState,
  type PlayerChoice,
  type StageState,
} from '../game';

export type AppScreen = 'title' | 'game';
export type MainView = 'idle' | 'casting';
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

function fallbackTraits(): string[] {
  return getDefaultTraitsForDimensions(['秩序', '传统性', '信仰'], 3);
}

let chatIdCounter = 0;

function nextChatId(): string {
  chatIdCounter += 1;
  return `chat-${chatIdCounter}`;
}

function pickProcessingMessage(): string {
  const idx = Math.floor(Math.random() * PROCESSING_MESSAGES.length);
  return PROCESSING_MESSAGES[idx] ?? PROCESSING_MESSAGES[0];
}

export type StatusPanelView = WorldStatePanelSnapshot & {
  tendencies: { name: string; bar: string; degreeLabel: string; value: number }[];
};

export interface GameContextValue {
  screen: AppScreen;
  mainView: MainView;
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
  memoryTreesByEventId: Record<string, MemoryTreeNode[]>;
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
  return {
    stage: '萌芽时代',
    traitDescriptions: [],
    currentTitle: null,
    recentEvents: [],
    activeOracleWindow: [],
    fullOracleHistory: [],
    fullChronicle: [],
    unlockedPerspectives: [],
    tendencies: [],
  };
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [screen, setScreen] = useState<AppScreen>('title');
  const [mainView, setMainView] = useState<MainView>('idle');
  const [cyclePhase, setCyclePhase] = useState<CyclePhase>('opening');
  const [roundNumber, setRoundNumber] = useState(0);
  const [processingMessage, setProcessingMessage] = useState('');
  const [eventsReady, setEventsReady] = useState(false);
  const [statusPanelOpen, setStatusPanelOpen] = useState(false);
  const [restartConfirmOpen, setRestartConfirmOpen] = useState(false);

  const [hiddenState, setHiddenState] = useState<HiddenState>(() =>
    createInitialHiddenState(),
  );
  const [stageState, setStageState] = useState<StageState>(() =>
    createInitialStageState(),
  );
  const [unlockedPerspectives, setUnlockedPerspectives] = useState<string[]>(
    () => getInitialPerspectives(),
  );
  const [oracleWindow, setOracleWindow] = useState<OracleSeed[]>([]);
  const [fullOracleHistory, setFullOracleHistory] = useState<OracleSeed[]>([]);
  const [currentTitle, setCurrentTitle] = useState<DivineTitle | null>(null);
  const [eventHistory, setEventHistory] = useState<CivilizationEvent[]>([]);
  const [memoryTreesByEventId, setMemoryTreesByEventId] = useState<
    Record<string, MemoryTreeNode[]>
  >({});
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
  const [traitDescriptions, setTraitDescriptions] = useState<string[]>([]);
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

  const showDimOverlay = mainView === 'casting';
  const drawerExpanded = mainView === 'casting';
  const isProcessing = cyclePhase === 'processing';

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
    setMainView('idle');
    setCyclePhase('opening');
    setRoundNumber(0);
    setProcessingMessage('');
    setEventsReady(false);
    setStatusPanelOpen(false);
    setRestartConfirmOpen(false);
    setHiddenState(createInitialHiddenState());
    setStageState(createInitialStageState());
    setUnlockedPerspectives(getInitialPerspectives());
    setOracleWindow([]);
    setFullOracleHistory([]);
    setCurrentTitle(null);
    setEventHistory([]);
    setMemoryTreesByEventId({});
    setChronicleEntries([]);
    setCurrentChronicleText('');
    setChatLog([]);
    setCurrentEvents([]);
    setLatestOracleSpeech('');
    setCurrentVillagers([]);
    setCandidateCards(buildInitialCandidates());
    setTraitDescriptions([]);
    setStatusSnapshot(emptyStatusSnapshot());
    setSelectedChoice(null);
    setFreeTextInput('');
    setOracleVisualState('listening');
    setConsecutiveSilenceCount(0);
    setLastSceneGuideRound(0);
    setHadMythicLastRound(false);
  }, []);

  const runOpening = useCallback(() => {
    const villagers = buildOpeningVillagerSpeeches();
    setCurrentVillagers(villagerSpeechesToAppearance(villagers, 0));
    setLatestOracleSpeech(OPENING_ORACLE_SPEECH);
    setOracleVisualState('speaking');
    appendChat('oracle', OPENING_ORACLE_SPEECH, 0);
    setCyclePhase('awaiting_oracle');
  }, [appendChat]);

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
    if (isProcessing || cyclePhase !== 'awaiting_oracle') return;
    setSelectedChoice(null);
    setFreeTextInput('');
    setMainView('casting');
    setOracleVisualState('idle');
  }, [isProcessing, cyclePhase]);

  const closeCasting = useCallback(() => {
    setMainView('idle');
    setSelectedChoice(null);
    setFreeTextInput('');
    setOracleVisualState('idle');
  }, []);

  const selectChoice = useCallback((choice: PlayerChoice) => {
    setSelectedChoice(choice);
    setFreeTextInput('');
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
      latestEventSummary: string;
      mythicRelease: boolean;
      wasSilence: boolean;
      traits: string[];
      layer2Events?: [GeneratedEvent, GeneratedEvent];
      unlockedPerspectives: string[];
    }) => {
      const activeWindow = getActiveWindow(oracleWindow);
      let nextCards = candidateCards;
      try {
        nextCards = await buildNextCandidates({
          activeWindow,
          traitDescriptions: input.traits,
          latestEventSummary: input.latestEventSummary,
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

      if (input.mythicRelease && input.layer2Events) {
        const perspective = pickMythicEchoPerspective(
          input.unlockedPerspectives,
          [],
        );
        try {
          const { speech } = await fetchMythicEchoVillager({
            events: input.layer2Events,
            perspective,
            unlockedPerspectives: input.unlockedPerspectives,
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
    [oracleWindow, candidateCards],
  );

  const applyLayer3AndSync = useCallback(
    (
      layer3: Awaited<ReturnType<typeof generateNarrative>>,
      events: CivilizationEvent[],
      nextRound: number,
      mythicRelease: boolean,
      includeSceneGuide: boolean,
      syncState: {
        hidden: HiddenState;
        stage: StageState;
        history: CivilizationEvent[];
        chronicle: ChronicleEntry[];
        window: OracleSeed[];
        oracleHist: OracleSeed[];
        perspectives: string[];
        title: DivineTitle | null;
      },
    ) => {
      setCurrentVillagers(
        villagerSpeechesToAppearance(layer3.villagerSpeeches, nextRound),
      );
      setCurrentChronicleText(layer3.chronicle.text);
      setChronicleEntries(syncState.chronicle);
      setLatestOracleSpeech(layer3.oracleSpeech);
      setOracleVisualState('speaking');
      appendChat('oracle', layer3.oracleSpeech, nextRound);
      setTraitDescriptions(layer3.traitDescriptions);

      const trees: Record<string, MemoryTreeNode[]> = {};
      for (const evt of events) {
        trees[evt.id] = evt.memoryTreeNodes;
      }
      setMemoryTreesByEventId((prev) => ({ ...prev, ...trees }));

      const snap = buildWorldStateSnapshot({
        hiddenState: syncState.hidden,
        stageState: syncState.stage,
        traitDescriptions: layer3.traitDescriptions,
        currentTitle: syncState.title,
        eventHistory: syncState.history,
        oracleWindow: syncState.window,
        fullOracleHistory: syncState.oracleHist,
        fullChronicle: syncState.chronicle,
        unlockedPerspectives: syncState.perspectives,
      });
      setStatusSnapshot({ ...snap, tendencies: snap.tendencies });
      if (syncState.title) {
        setCurrentTitle(syncState.title);
      } else if (layer3.traitDescriptions.length) {
        setCurrentTitle(snap.currentTitle);
      }

      if (includeSceneGuide) {
        setLastSceneGuideRound(nextRound);
      }
      setHadMythicLastRound(mythicRelease);
    },
    [appendChat],
  );

  const runSilenceRound = useCallback(async () => {
    if (processingRef.current) return;
    processingRef.current = true;
    const nextRound = roundNumber + 1;
    const activeWindow = getActiveWindow(oracleWindow);

    setCyclePhase('processing');
    setProcessingMessage(pickProcessingMessage());
    setEventsReady(false);
    setMainView('idle');

    let stateAfterSilence = applySilencePressure(hiddenState, activeWindow);
    setHiddenState(stateAfterSilence);

    try {
      const statusResult = await fetchSilenceStatusVillagers({
        unlockedPerspectives,
        consecutiveSilenceCount: consecutiveSilenceCount + 1,
      });
      setCurrentVillagers(
        villagerSpeechesToAppearance(statusResult.speeches, nextRound),
      );
    } catch {
      /* keep prior villagers on failure */
    }

    let layer2;
    try {
      layer2 = await generateEvent({
        hiddenState: stateAfterSilence,
        activeOracleWindow: activeWindow,
        roundNumber: nextRound,
        isSilenceRound: true,
      });
    } catch {
      const e1Summary = '人们开始回头翻找旧的神谕。';
      const e2Summary = '祭司阶层在古卷中寻找解释。';
      layer2 = {
        events: [
          {
            eventSummary: e1Summary,
            misinterpretationRationale: '沉默中被过度解读。',
            memoryTreeNodes: buildPlaceholderMemoryTree(
              activeWindow,
              e1Summary,
              true,
            ),
            isMythicEvent: false,
          },
          {
            eventSummary: e2Summary,
            misinterpretationRationale: '旧谕被重新诵读。',
            memoryTreeNodes: buildPlaceholderMemoryTree(
              activeWindow,
              e2Summary,
              true,
            ),
            isMythicEvent: false,
          },
        ],
        delta: {},
        interpretation_drift: 0.35,
        isMythicRelease: false,
      } as Awaited<ReturnType<typeof generateEvent>>;
    }

    const events = generatedEventsToCivilization(layer2.events);
    setCurrentEvents(events);
    setEventHistory((prev) => [...prev, ...events]);
    setEventsReady(true);

    const anchor = resolveValueAnchorForLayer2(stateAfterSilence);
    stateAfterSilence = processLayer2Result({
      hiddenState: stateAfterSilence,
      layer2,
      valueAnchor: anchor,
      preRoundPressure: stateAfterSilence.drift_pressure,
    });
    setHiddenState(stateAfterSilence);

    const transition = evaluateStageTransition({
      stageState,
      hiddenState: stateAfterSilence,
      driftPressure: stateAfterSilence.drift_pressure,
      hadMythicRelease: layer2.isMythicRelease,
    });
    setStageState(transition.stageState);
    const newPerspectives = transition.stageChanged
      ? unlockPerspectivesForStage(unlockedPerspectives, transition.newStage)
      : unlockedPerspectives;
    if (transition.stageChanged) {
      setUnlockedPerspectives(newPerspectives);
    }

    const perspectives = pickPerspectivesForRound(newPerspectives, 1);

    let titleForSync = currentTitle;
    if (transition.stageChanged) {
      const newTitle = computeDivineTitle(
        stateAfterSilence,
        fullOracleHistory,
      );
      setCurrentTitle(newTitle);
      titleForSync = newTitle;
    }

    let layer3;
    try {
      layer3 = await generateNarrative({
        events: layer2.events,
        hiddenState: stateAfterSilence,
        roundNumber: nextRound,
        unlockedPerspectives: newPerspectives,
        flags: {
          villagerCount: 1,
          perspectives,
          isMythicRelease: layer2.isMythicRelease,
          includeSceneGuide: false,
          isSilenceRound: true,
          consecutiveSilenceCount: consecutiveSilenceCount + 1,
          stageChanged: transition.stageChanged,
          previousStage: stageState.currentStage,
          newStage: transition.newStage,
          titleRationale: transition.stageChanged
            ? titleForSync?.rationale
            : undefined,
        },
      });
    } catch {
      layer3 = {
        villagerSpeeches: perspectives.map((p, i) => ({
          id: `v-fb-${i}`,
          text: '变化来得比预想更快。',
          perspective: p,
          triggeredAt: Date.now(),
          triggerReason: '事件反应' as const,
        })),
        chronicle: {
          id: `c-fb-${Date.now()}`,
          text: `第${nextRound}纪元，天空沉寂，旧谕被重新解读。`,
          relatedEventId: events[0]?.id ?? '',
          timestamp: Date.now(),
        },
        oracleSpeech: pickOracleFallbackSpeech(),
        traitDescriptions: traitDescriptions.length
          ? traitDescriptions
          : fallbackTraits(),
      };
    }

    applyLayer3AndSync(
      layer3,
      events,
      nextRound,
      layer2.isMythicRelease,
      false,
      {
        hidden: stateAfterSilence,
        stage: transition.stageState,
        history: [...eventHistory, ...events],
        chronicle: [...chronicleEntries, layer3.chronicle],
        window: oracleWindow,
        oracleHist: fullOracleHistory,
        perspectives: newPerspectives,
        title: titleForSync,
      },
    );

    await finishRound({
      nextRound,
      latestEventSummary: events[0]?.summary ?? '',
      mythicRelease: layer2.isMythicRelease,
      wasSilence: true,
      traits: layer3.traitDescriptions,
      layer2Events: layer2.events,
      unlockedPerspectives: newPerspectives,
    });
  }, [
    roundNumber,
    oracleWindow,
    hiddenState,
    unlockedPerspectives,
    consecutiveSilenceCount,
    stageState,
    chronicleEntries,
    currentTitle,
    eventHistory,
    fullOracleHistory,
    traitDescriptions,
    applyLayer3AndSync,
    finishRound,
  ]);

  const runOracleRound = useCallback(
    async (playerText: string, semanticOrigin: 'preset' | 'freeform') => {
      if (processingRef.current) return;
      processingRef.current = true;
      const nextRound = roundNumber + 1;
      const activeWindow = getActiveWindow(oracleWindow);

      setCyclePhase('processing');
      setProcessingMessage(pickProcessingMessage());
      setEventsReady(false);
      setMainView('idle');

      let currentSeed: OracleSeed;
      try {
        currentSeed = await normalizeOracle(playerText, semanticOrigin);
      } catch {
        const template = Object.values(ORACLE_TEMPLATE_MAP).find(
          (t) => t.oracle_text === playerText,
        );
        currentSeed = template
          ? buildOracleSeed(template, semanticOrigin)
          : buildOracleSeed(
              {
                id: 'fallback',
                oracle_text: playerText,
                category: '秩序观',
                intensity: 0.5,
                interpretation_scope: 'worldview',
                cognitive_operation: 'amplify',
                value_anchor: '秩序',
              },
              semanticOrigin,
            );
      }

      const nextWindow = pushOracleSeed(oracleWindow, currentSeed);
      setOracleWindow(nextWindow);
      setFullOracleHistory((prev) => [...prev, currentSeed]);

      const pressureResult = computePreRoundPressure({
        hiddenState,
        activeWindow,
        currentSeed,
        fullHistory: [...fullOracleHistory, currentSeed],
        isSilence: false,
      });

      let layer2;
      try {
        layer2 = await generateEvent({
          hiddenState: {
            ...hiddenState,
            drift_pressure: pressureResult.pressure,
          },
          activeOracleWindow: getActiveWindow(nextWindow),
          currentOracleSeed: currentSeed,
          roundNumber: nextRound,
          isSilenceRound: false,
        });
      } catch {
        const e1Summary = `人们开始以新的方式理解「${currentSeed.oracle_text}」。`;
        const e2Summary = '村落里流传着与此相关的议论。';
        const fallbackWindow = getActiveWindow(nextWindow);
        layer2 = {
          events: [
            {
              eventSummary: e1Summary,
              misinterpretationRationale: '神谕被字面理解。',
              memoryTreeNodes: buildPlaceholderMemoryTree(
                fallbackWindow,
                e1Summary,
              ),
              isMythicEvent: false,
            },
            {
              eventSummary: e2Summary,
              misinterpretationRationale: '不同群体产生分歧性解读。',
              memoryTreeNodes: buildPlaceholderMemoryTree(
                fallbackWindow,
                e2Summary,
              ),
              isMythicEvent: false,
            },
          ],
          delta: { [currentSeed.value_anchor]: '↑' },
          interpretation_drift: 0.35,
          isMythicRelease: pressureResult.isMythicRelease,
        } as Awaited<ReturnType<typeof generateEvent>>;
      }

      const events = generatedEventsToCivilization(layer2.events);
      setCurrentEvents(events);
      setEventHistory((prev) => [...prev, ...events]);
      setEventsReady(true);

      let newHidden = processLayer2Result({
        hiddenState,
        layer2,
        valueAnchor: currentSeed.value_anchor,
        preRoundPressure: pressureResult.pressure,
      });
      setHiddenState(newHidden);

      const transition = evaluateStageTransition({
        stageState,
        hiddenState: newHidden,
        driftPressure: newHidden.drift_pressure,
        hadMythicRelease: layer2.isMythicRelease,
      });
      setStageState(transition.stageState);
      const newPerspectives = transition.stageChanged
        ? unlockPerspectivesForStage(unlockedPerspectives, transition.newStage)
        : unlockedPerspectives;
      if (transition.stageChanged) {
        setUnlockedPerspectives(newPerspectives);
      }

      const villagerCount = computeVillagerCount(
        layer2.interpretation_drift,
        newHidden,
      );
      const perspectives = pickPerspectivesForRound(
        newPerspectives,
        villagerCount,
      );
      const includeSceneGuide = shouldIncludeSceneGuide(
        nextRound,
        lastSceneGuideRound,
        hadMythicLastRound,
      );

      let titleForSync = currentTitle;
      if (transition.stageChanged) {
        const newTitle = computeDivineTitle(newHidden, [
          ...fullOracleHistory,
          currentSeed,
        ]);
        setCurrentTitle(newTitle);
        titleForSync = newTitle;
      }

      let layer3;
      try {
        layer3 = await generateNarrative({
          currentOracleSeed: currentSeed,
          events: layer2.events,
          hiddenState: newHidden,
          roundNumber: nextRound,
          unlockedPerspectives: newPerspectives,
          flags: {
            villagerCount,
            perspectives,
            isMythicRelease: layer2.isMythicRelease,
            includeSceneGuide,
            isSilenceRound: false,
            stageChanged: transition.stageChanged,
            previousStage: stageState.currentStage,
            newStage: transition.newStage,
            titleRationale: transition.stageChanged
              ? titleForSync?.rationale
              : undefined,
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
            text: `第${nextRound}纪元，世界在神谕下悄然偏移。`,
            relatedEventId: events[0]?.id ?? '',
            timestamp: Date.now(),
          },
          oracleSpeech: pickOracleFallbackSpeech(),
          traitDescriptions: traitDescriptions.length
            ? traitDescriptions
            : fallbackTraits(),
        };
      }

      applyLayer3AndSync(
        layer3,
        events,
        nextRound,
        layer2.isMythicRelease,
        includeSceneGuide,
        {
          hidden: newHidden,
          stage: transition.stageState,
          history: [...eventHistory, ...events],
          chronicle: [...chronicleEntries, layer3.chronicle],
          window: nextWindow,
          oracleHist: [...fullOracleHistory, currentSeed],
          perspectives: newPerspectives,
          title: titleForSync,
        },
      );

      await finishRound({
        nextRound,
        latestEventSummary: events[0]?.summary ?? '',
        mythicRelease: layer2.isMythicRelease,
        wasSilence: false,
        traits: layer3.traitDescriptions,
        layer2Events: layer2.events,
        unlockedPerspectives: newPerspectives,
      });
    },
    [
      roundNumber,
      oracleWindow,
      hiddenState,
      fullOracleHistory,
      stageState,
      unlockedPerspectives,
      lastSceneGuideRound,
      hadMythicLastRound,
      chronicleEntries,
      currentTitle,
      eventHistory,
      traitDescriptions,
      applyLayer3AndSync,
      finishRound,
    ],
  );

  const confirmOracleChoice = useCallback(() => {
    if (cyclePhase !== 'awaiting_oracle' || processingRef.current) return;

    const trimmedFree = freeTextInput.trim();
    const hasFreeText = trimmedFree.length > 0;

    if (!selectedChoice && !hasFreeText) return;

    if (selectedChoice && isSilenceChoice(selectedChoice)) {
      appendChat('player', SILENCE_PLAYER_LABEL, roundNumber);
      setOracleVisualState('mute');
      setSelectedChoice(null);
      setFreeTextInput('');
      void runSilenceRound();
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
    void runOracleRound(playerText, semanticOrigin);
  }, [
    cyclePhase,
    freeTextInput,
    selectedChoice,
    roundNumber,
    candidateCards,
    appendChat,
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
      cyclePhase,
      roundNumber,
      processingMessage,
      eventsReady,
      statusPanelOpen,
      restartConfirmOpen,
      activeOracleWindow: getActiveWindow(oracleWindow),
      fullOracleHistory,
      chronicleEntries,
      currentChronicleText,
      chatLog,
      currentEvents,
      memoryTreesByEventId,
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
      cyclePhase,
      roundNumber,
      processingMessage,
      eventsReady,
      statusPanelOpen,
      restartConfirmOpen,
      oracleWindow,
      fullOracleHistory,
      chronicleEntries,
      currentChronicleText,
      chatLog,
      currentEvents,
      memoryTreesByEventId,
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
