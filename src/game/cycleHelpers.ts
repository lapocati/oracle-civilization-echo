import type {
  CausalChainEntry,
  ChronicleEntry,
  CivilizationEvent,
  GeneratedEvent,
  HiddenState,
  InterpretationDrift,
  OracleSeed,
  VillagerSpeech,
  WorldMaturity,
  WorldSnapshot,
  WorldStatePanelSnapshot,
} from '@shared/types';
import { FIXED_PERSPECTIVES, buildTendencyBars } from '@shared/engine';
import { createInitialWorldMaturity } from '@shared/engine/maturity';

const DRIFT_RANK: Record<InterpretationDrift, number> = {
  low: 0,
  mid: 1,
  high: 2,
  mythic: 3,
};

export function isSevereMisread(events: GeneratedEvent[]): boolean {
  return events.some((e) => {
    const outcome = e.interpretation_outcome ?? 'misread';
    if (outcome !== 'misread') return false;
    return e.interpretation_drift === 'high' || e.interpretation_drift === 'mythic';
  });
}

export function computeVillagerCount(
  events: GeneratedEvent[],
  options?: { maturityStageChanged?: boolean },
): number {
  let count = 2;
  const maxDrift = maxInterpretationDrift(events);
  if (maxDrift === 'high' || maxDrift === 'mythic') count += 1;
  if (options?.maturityStageChanged) count += 1;
  return Math.min(3, count);
}

export function maxInterpretationDrift(
  events: GeneratedEvent[],
): InterpretationDrift {
  let best: InterpretationDrift = 'low';
  for (const e of events) {
    if (DRIFT_RANK[e.interpretation_drift] > DRIFT_RANK[best]) {
      best = e.interpretation_drift;
    }
  }
  return best;
}

export function isMythicRound(events: GeneratedEvent[]): boolean {
  return events.some(
    (e) => e.interpretation_drift === 'mythic' || e.isMythicEvent,
  );
}

export function padEventsForLayer3(
  events: GeneratedEvent[],
): [GeneratedEvent, GeneratedEvent] {
  const first = events[0]!;
  return [first, events[1] ?? first];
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
  return gap >= 3;
}

export function pickPerspectivesForRound(
  pool: readonly string[],
  count: number,
): string[] {
  const available = [...pool];
  const picked: string[] = [];
  while (picked.length < count && available.length > 0) {
    const idx = Math.floor(Math.random() * available.length);
    picked.push(available.splice(idx, 1)[0]!);
  }
  return picked;
}

export function pickMythicEchoPerspective(
  pool: readonly string[],
  usedPerspectives: string[],
): string {
  const available = pool.filter((p) => !usedPerspectives.includes(p));
  const source = available.length > 0 ? available : [...pool];
  return source[Math.floor(Math.random() * source.length)] ?? '农夫';
}

export function generatedEventsToCivilization(
  events: GeneratedEvent[],
  now = Date.now(),
): CivilizationEvent[] {
  return events.map((e, i) => ({
    id: `evt-${now}-${i}`,
    summary: e.eventSummary,
    timestamp: now + i,
    causalChain: [e.misinterpretationRationale],
    memoryTreeNodes: e.memoryTreeNodes ?? [],
    isMythicEvent: e.isMythicEvent,
    causal_narrative: e.causal_narrative,
    interpretation_drift: e.interpretation_drift,
    interpretation_outcome: e.interpretation_outcome,
    relatedOracleIds: e.relatedOracleIds,
  }));
}

export function buildCausalChainEntries(
  events: GeneratedEvent[],
  civilizationEvents: CivilizationEvent[],
  round: number,
): CausalChainEntry[] {
  return events.map((e, i) => ({
    id: `cc-${civilizationEvents[i]?.id ?? round}-${i}`,
    chainText: e.causal_narrative,
    relatedOracleIds: e.relatedOracleIds ?? [],
    relatedEventIds: civilizationEvents[i]?.id ? [civilizationEvents[i]!.id] : [],
    createdAtRound: round,
    interpretation_outcome: e.interpretation_outcome,
  }));
}

export function buildWorldStateSnapshot(input: {
  hiddenState: HiddenState;
  worldSnapshot: WorldSnapshot | null;
  worldMaturity: WorldMaturity;
  eventHistory: CivilizationEvent[];
  activeOracleWindow: OracleSeed[];
  oracleLibrary: OracleSeed[];
  fullOracleHistory: OracleSeed[];
  fullChronicle: ChronicleEntry[];
  causalChainEntries: CausalChainEntry[];
}): WorldStatePanelSnapshot & {
  tendencies: ReturnType<typeof buildTendencyBars>;
} {
  const maturity = input.worldMaturity ?? createInitialWorldMaturity();
  return {
    stage: `${maturity.overall}% · ${maturity.stage}`,
    traitDescriptions: [],
    currentTitle: null,
    recentEvents: input.eventHistory.slice(-6).map((e) => e.summary),
    activeOracleWindow: input.activeOracleWindow,
    fullOracleHistory: input.fullOracleHistory,
    fullChronicle: input.fullChronicle,
    unlockedPerspectives: [...FIXED_PERSPECTIVES],
    worldSnapshot: input.worldSnapshot,
    worldMaturity: maturity,
    hiddenState: input.hiddenState,
    oracleLibrary: input.oracleLibrary,
    causalChainEntries: input.causalChainEntries,
    tendencies: buildTendencyBars(input.hiddenState),
  };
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

export function getFixedPerspectives(): readonly string[] {
  return FIXED_PERSPECTIVES;
}
