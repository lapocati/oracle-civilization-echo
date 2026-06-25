import type {
  ChronicleEntry,
  CivilizationEvent,
  DivineTitle,
  GeneratedEvent,
  HiddenState,
  OracleSeed,
  ValueAnchor,
  VillagerSpeech,
  WorldStatePanelSnapshot,
} from '@shared/types';
import { DRIFT_PRESSURE_CONFIG, VALUE_ANCHORS } from '@shared/engine';
import { buildTendencyBars } from '@shared/engine';
import type { StageLabel, StageState } from './stage';
import { computeDivineTitle } from './title';
import { getDominantDimension } from './stage';

const EXTREME_HIGH = 85;
const EXTREME_LOW = 15;

export function computeVillagerCount(
  interpretationDrift: number,
  hiddenState: HiddenState,
): number {
  let count = 1;
  if (interpretationDrift >= 0.6) count += 1;
  const hasExtreme = VALUE_ANCHORS.some(
    (dim) => hiddenState[dim] >= EXTREME_HIGH || hiddenState[dim] <= EXTREME_LOW,
  );
  if (hasExtreme) count += 1;
  return Math.min(3, count);
}

export function shouldIncludeSceneGuide(
  roundNumber: number,
  lastSceneGuideRound: number,
  hadMythicLastRound: boolean,
): boolean {
  if (hadMythicLastRound) return true;
  const gap = roundNumber - lastSceneGuideRound;
  if (gap >= 6) return true;
  if (gap < 2) return false;
  return gap >= 3 && gap <= 5 && Math.random() < 0.5;
}

export function pickPerspectivesForRound(
  unlocked: string[],
  count: number,
): string[] {
  const pool = [...unlocked];
  const picked: string[] = [];
  while (picked.length < count && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    picked.push(pool.splice(idx, 1)[0]!);
  }
  return picked;
}

export function pickMythicEchoPerspective(
  unlocked: string[],
  usedPerspectives: string[],
): string {
  const pool = unlocked.filter((p) => !usedPerspectives.includes(p));
  const source = pool.length > 0 ? pool : unlocked;
  return source[Math.floor(Math.random() * source.length)] ?? '农夫';
}

export function generatedEventsToCivilization(
  events: [GeneratedEvent, GeneratedEvent],
  now = Date.now(),
): CivilizationEvent[] {
  return events.map((e, i) => ({
    id: `evt-${now}-${i}`,
    summary: e.eventSummary,
    timestamp: now + i,
    causalChain: [e.misinterpretationRationale],
    memoryTreeNodes: e.memoryTreeNodes,
    isMythicEvent: e.isMythicEvent,
  }));
}

export function buildWorldStateSnapshot(input: {
  hiddenState: HiddenState;
  stageState: StageState;
  traitDescriptions: string[];
  currentTitle: DivineTitle | null;
  eventHistory: CivilizationEvent[];
  oracleWindow: OracleSeed[];
  fullOracleHistory: OracleSeed[];
  fullChronicle: ChronicleEntry[];
  unlockedPerspectives: string[];
}): WorldStatePanelSnapshot & {
  tendencies: ReturnType<typeof buildTendencyBars>;
} {
  const title =
    input.currentTitle ??
    computeDivineTitle(input.hiddenState, input.fullOracleHistory);

  return {
    stage: input.stageState.currentStage,
    traitDescriptions: input.traitDescriptions,
    currentTitle: title,
    recentEvents: input.eventHistory.slice(-6).map((e) => e.summary),
    activeOracleWindow: input.oracleWindow.filter((s) => s.isActive),
    fullOracleHistory: input.fullOracleHistory,
    fullChronicle: input.fullChronicle,
    unlockedPerspectives: input.unlockedPerspectives,
    tendencies: buildTendencyBars(input.hiddenState),
  };
}

export function resolveValueAnchorForLayer2(
  hiddenState: HiddenState,
  seed?: OracleSeed,
): ValueAnchor {
  if (seed) return seed.value_anchor;
  return getDominantDimension(hiddenState) ?? '秩序';
}

export function villagerSpeechesToAppearance(
  speeches: VillagerSpeech[],
  roundNumber: number,
) {
  return speeches.map((s) => ({
    perspective: s.perspective,
    lineText: s.text,
    turn: roundNumber,
    triggerReason: s.triggerReason,
  }));
}

export function isMythicPressure(pressure: number): boolean {
  return pressure >= DRIFT_PRESSURE_CONFIG.high_threshold;
}

export function stageLabelDisplay(stage: StageLabel): string {
  return stage;
}
