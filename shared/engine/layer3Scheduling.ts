import type { GeneratedEvent, InterpretationDrift } from '../types.js';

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

export function maxInterpretationDrift(events: GeneratedEvent[]): InterpretationDrift {
  let best: InterpretationDrift = 'low';
  for (const e of events) {
    if (DRIFT_RANK[e.interpretation_drift] > DRIFT_RANK[best]) {
      best = e.interpretation_drift;
    }
  }
  return best;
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

export function padEventsForLayer3(
  events: GeneratedEvent[],
): [GeneratedEvent, GeneratedEvent] {
  const first = events[0]!;
  return [first, events[1] ?? first];
}
