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
import {
  CYCLE_COUNT,
  getCycleScript,
  SILENCE_PLAYER_LABEL,
  type StatusPanelMock,
} from '../demo/presetScripts';
import {
  addFreeformSlot,
  addSlotFromCard,
  canActivateCard,
  getCardDisplayText,
  isSilenceChoice,
  pushOracleSlot,
  resetSlotCounter,
  type CharacterAppearance,
  type OracleSlot,
  type OracleVisualState,
  type PlayerChoice,
} from '../game';

export type AppScreen = 'title' | 'game';
export type MainView = 'idle' | 'casting';

export type ChatRole = 'oracle' | 'player';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
  cycleIndex: number;
}

export type RevealStep = 'slots' | 'events' | 'oracle' | 'villagers' | 'chronicle';

const REVEAL_STEPS: RevealStep[] = [
  'slots',
  'events',
  'oracle',
  'villagers',
  'chronicle',
];

const REVEAL_DELAY_MS = 1500;

let chatIdCounter = 0;

function nextChatId(): string {
  chatIdCounter += 1;
  return `chat-${chatIdCounter}`;
}

function mapVillagers(
  script: ReturnType<typeof getCycleScript>,
  cycleIndex: number,
): CharacterAppearance[] {
  return script.villagers.map((v) => ({
    role: v.role,
    turn: cycleIndex + 1,
    lineText: v.line,
  }));
}

export interface GameContextValue {
  screen: AppScreen;
  mainView: MainView;
  cycleIndex: number;
  autoRevealing: boolean;
  revealStep: RevealStep | null;
  revealedSteps: Set<RevealStep>;
  statusPanelOpen: boolean;
  restartConfirmOpen: boolean;
  activeSlots: OracleSlot[];
  allSlotsEver: OracleSlot[];
  chronicleEntries: string[];
  currentChronicleText: string;
  chatLog: ChatMessage[];
  currentEvents: [string, string];
  latestOracleSpeech: string;
  currentVillagers: CharacterAppearance[];
  currentCandidates: string[];
  currentStatusSnapshot: StatusPanelMock;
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

export function GameProvider({ children }: { children: ReactNode }) {
  const [screen, setScreen] = useState<AppScreen>('title');
  const [mainView, setMainView] = useState<MainView>('idle');
  const [cycleIndex, setCycleIndex] = useState(0);
  const [autoRevealing, setAutoRevealing] = useState(false);
  const [revealStep, setRevealStep] = useState<RevealStep | null>(null);
  const [revealedSteps, setRevealedSteps] = useState<Set<RevealStep>>(
    () => new Set(),
  );
  const [statusPanelOpen, setStatusPanelOpen] = useState(false);
  const [restartConfirmOpen, setRestartConfirmOpen] = useState(false);

  const [activeSlots, setActiveSlots] = useState<OracleSlot[]>([]);
  const [allSlotsEver, setAllSlotsEver] = useState<OracleSlot[]>([]);
  const [chronicleEntries, setChronicleEntries] = useState<string[]>([]);
  const [currentChronicleText, setCurrentChronicleText] = useState('');
  const [chatLog, setChatLog] = useState<ChatMessage[]>([]);
  const [currentEvents, setCurrentEvents] = useState<[string, string]>(['', '']);
  const [latestOracleSpeech, setLatestOracleSpeech] = useState('');
  const [currentVillagers, setCurrentVillagers] = useState<
    CharacterAppearance[]
  >([]);
  const [currentCandidates, setCurrentCandidates] = useState<string[]>([]);
  const [currentStatusSnapshot, setCurrentStatusSnapshot] =
    useState<StatusPanelMock>(getCycleScript(0).statusSnapshot);
  const [selectedChoice, setSelectedChoice] = useState<PlayerChoice | null>(
    null,
  );
  const [freeTextInput, setFreeTextInput] = useState('');
  const [oracleVisualState, setOracleVisualState] =
    useState<OracleVisualState>('idle');

  const revealTimeoutRef = useRef<number | null>(null);
  const pendingRevealRef = useRef<{
    mode: 'opening' | 'postOracle';
    scriptIndex: number;
    pendingSlots?: OracleSlot[];
    playerText?: string;
  } | null>(null);
  const pendingOpeningRef = useRef(false);

  const showDimOverlay = mainView === 'casting';
  const drawerExpanded = mainView === 'casting';

  const clearRevealTimeout = useCallback(() => {
    if (revealTimeoutRef.current !== null) {
      window.clearTimeout(revealTimeoutRef.current);
      revealTimeoutRef.current = null;
    }
  }, []);

  const resetAll = useCallback(() => {
    clearRevealTimeout();
    pendingRevealRef.current = null;
    pendingOpeningRef.current = false;
    chatIdCounter = 0;
    resetSlotCounter();
    setMainView('idle');
    setCycleIndex(0);
    setAutoRevealing(false);
    setRevealStep(null);
    setRevealedSteps(new Set());
    setStatusPanelOpen(false);
    setRestartConfirmOpen(false);
    setActiveSlots([]);
    setAllSlotsEver([]);
    setChronicleEntries([]);
    setCurrentChronicleText('');
    setChatLog([]);
    setCurrentEvents(['', '']);
    setLatestOracleSpeech('');
    setCurrentVillagers([]);
    setCurrentCandidates(getCycleScript(0).candidateCardIds);
    setCurrentStatusSnapshot(getCycleScript(0).statusSnapshot);
    setSelectedChoice(null);
    setFreeTextInput('');
    setOracleVisualState('listening');
  }, [clearRevealTimeout]);

  const appendChat = useCallback(
    (role: ChatRole, text: string, atCycle: number) => {
      setChatLog((prev) => [
        ...prev,
        { id: nextChatId(), role, text, cycleIndex: atCycle },
      ]);
    },
    [],
  );

  const applyRevealStep = useCallback(
    (
      step: RevealStep,
      script: ReturnType<typeof getCycleScript>,
      pendingSlots?: OracleSlot[],
    ) => {
      switch (step) {
        case 'slots':
          if (pendingSlots) {
            setActiveSlots(pendingSlots);
          }
          break;
        case 'events':
          setCurrentEvents(script.events);
          break;
        case 'oracle':
          setLatestOracleSpeech(script.oracleAfterReveal);
          setOracleVisualState('speaking');
          appendChat('oracle', script.oracleAfterReveal, script.cycleIndex);
          break;
        case 'villagers':
          setCurrentVillagers(mapVillagers(script, script.cycleIndex));
          break;
        case 'chronicle':
          setCurrentChronicleText(script.chronicle);
          setChronicleEntries((prev) => [...prev, script.chronicle]);
          setCurrentStatusSnapshot(script.statusSnapshot);
          break;
        default:
          break;
      }
      setRevealedSteps((prev) => new Set([...prev, step]));
      setRevealStep(step);
    },
    [appendChat],
  );

  const runRevealSequence = useCallback(
    (
      mode: 'opening' | 'postOracle',
      scriptIndex: number,
      pendingSlots?: OracleSlot[],
    ) => {
      clearRevealTimeout();
      const script = getCycleScript(scriptIndex);
      pendingRevealRef.current = { mode, scriptIndex, pendingSlots };
      setAutoRevealing(true);
      setRevealedSteps(new Set());
      setRevealStep(null);

      let stepIndex = 0;

      const advance = () => {
        const step = REVEAL_STEPS[stepIndex];
        if (!step) {
          setAutoRevealing(false);
          setRevealStep(null);
          pendingRevealRef.current = null;
          if (mode === 'postOracle') {
            setCycleIndex((prev) => (prev + 1) % CYCLE_COUNT);
            setOracleVisualState('idle');
          }
          return;
        }

        if (mode === 'opening' && step === 'slots') {
          stepIndex += 1;
          advance();
          return;
        }

        if (mode === 'opening' && step === 'oracle') {
          setLatestOracleSpeech(script.oracleOpening);
          setOracleVisualState('speaking');
          appendChat('oracle', script.oracleOpening, script.cycleIndex);
          setRevealedSteps((prev) => new Set([...prev, step]));
          setRevealStep(step);
        } else if (mode === 'opening' && step === 'chronicle') {
          stepIndex += 1;
          advance();
          return;
        } else {
          applyRevealStep(
            step,
            script,
            step === 'slots' ? pendingSlots : undefined,
          );
        }

        stepIndex += 1;
        revealTimeoutRef.current = window.setTimeout(advance, REVEAL_DELAY_MS);
      };

      advance();
    },
    [applyRevealStep, appendChat, clearRevealTimeout],
  );

  const startGame = useCallback(() => {
    resetAll();
    setScreen('game');
    pendingOpeningRef.current = true;
  }, [resetAll]);

  useEffect(() => {
    if (screen === 'game' && pendingOpeningRef.current) {
      pendingOpeningRef.current = false;
      const script = getCycleScript(0);
      setCurrentCandidates(script.candidateCardIds);
      runRevealSequence('opening', 0);
    }
  }, [screen, runRevealSequence]);

  useEffect(() => () => clearRevealTimeout(), [clearRevealTimeout]);

  const openCasting = useCallback(() => {
    if (autoRevealing) return;
    const script = getCycleScript(cycleIndex);
    setCurrentCandidates(script.candidateCardIds);
    setSelectedChoice(null);
    setFreeTextInput('');
    setMainView('casting');
    setOracleVisualState('idle');
  }, [autoRevealing, cycleIndex]);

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

  const confirmOracleChoice = useCallback(() => {
    const trimmedFree = freeTextInput.trim();
    const hasFreeText = trimmedFree.length > 0;
    if (!selectedChoice && !hasFreeText) return;

    let playerText: string;
    let nextSlots = activeSlots;

    if (hasFreeText) {
      playerText = trimmedFree;
      const newSlot = addFreeformSlot(trimmedFree, cycleIndex + 1);
      nextSlots = pushOracleSlot(activeSlots, newSlot);
      setAllSlotsEver((prev) => [...prev, newSlot]);
    } else if (selectedChoice && isSilenceChoice(selectedChoice)) {
      playerText = SILENCE_PLAYER_LABEL;
      setOracleVisualState('mute');
    } else if (selectedChoice) {
      if (!canActivateCard(selectedChoice, activeSlots)) return;
      playerText = getCardDisplayText(selectedChoice);
      const newSlot = addSlotFromCard(selectedChoice, cycleIndex + 1);
      nextSlots = pushOracleSlot(activeSlots, newSlot);
      setAllSlotsEver((prev) => [...prev, newSlot]);
    } else {
      return;
    }

    appendChat('player', playerText, cycleIndex);
    setMainView('idle');
    setSelectedChoice(null);
    setFreeTextInput('');
    runRevealSequence('postOracle', cycleIndex, nextSlots);
  }, [
    activeSlots,
    appendChat,
    cycleIndex,
    freeTextInput,
    runRevealSequence,
    selectedChoice,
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
      cycleIndex,
      autoRevealing,
      revealStep,
      revealedSteps,
      statusPanelOpen,
      restartConfirmOpen,
      activeSlots,
      allSlotsEver,
      chronicleEntries,
      currentChronicleText,
      chatLog,
      currentEvents,
      latestOracleSpeech,
      currentVillagers,
      currentCandidates,
      currentStatusSnapshot,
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
      cycleIndex,
      autoRevealing,
      revealStep,
      revealedSteps,
      statusPanelOpen,
      restartConfirmOpen,
      activeSlots,
      allSlotsEver,
      chronicleEntries,
      currentChronicleText,
      chatLog,
      currentEvents,
      latestOracleSpeech,
      currentVillagers,
      currentCandidates,
      currentStatusSnapshot,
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
