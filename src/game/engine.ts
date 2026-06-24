import { GAME_CONFIG } from './config';
import { FACTORS } from './factors';
import { ORACLE_CARD_MAP } from './oracleCards';
import type {
  ActiveFactorInstance,
  Dimension,
  EndingType,
  GuidanceLevel,
  OracleSlot,
  PlayerChoice,
  ResolutionResult,
} from './types';
import { DIMENSIONS } from './types';

let slotCounter = 0;

export function createSlotId(): string {
  slotCounter += 1;
  return `slot-${slotCounter}`;
}

export function resetSlotCounter(): void {
  slotCounter = 0;
}

export function createInitialStats(): Record<Dimension, number> {
  return {
    happiness: 3,
    survival: 3,
    order: 3,
    thought: 3,
  };
}

export function clampStat(value: number): number {
  return Math.max(GAME_CONFIG.statMin, Math.min(GAME_CONFIG.statMax, value));
}

export function statToFillPercent(value: number): number {
  return (value / GAME_CONFIG.statMax) * 100;
}

export function getGuidanceLevel(turn: number): GuidanceLevel {
  return turn <= GAME_CONFIG.oracleExplicitGuidanceTurns ? 'explicit' : 'silent';
}

export function canActivateCard(
  cardId: string,
  activeSlots: OracleSlot[],
): boolean {
  if (!GAME_CONFIG.enableDuplicateCard) {
    return !activeSlots.some((slot) => slot.cardId === cardId && !slot.removed);
  }
  return true;
}

export function getActiveDimensionSet(slots: OracleSlot[]): Set<Dimension> {
  const dimensions = new Set<Dimension>();
  for (const slot of slots) {
    if (!slot.removed) {
      dimensions.add(slot.anchorDimension);
    }
  }
  return dimensions;
}

function applyLiteralLayer(
  stats: Record<Dimension, number>,
  slots: OracleSlot[],
): Partial<Record<Dimension, number>> {
  const delta: Partial<Record<Dimension, number>> = {};
  for (const slot of slots) {
    if (slot.removed) continue;
    const dim = slot.anchorDimension;
    stats[dim] = clampStat(stats[dim] + GAME_CONFIG.literalMagnitude);
    delta[dim] = (delta[dim] ?? 0) + GAME_CONFIG.literalMagnitude;
  }
  return delta;
}

function applyRegressToMean(
  stats: Record<Dimension, number>,
  amount: number,
): Partial<Record<Dimension, number>> {
  const mean = GAME_CONFIG.regressionMean;
  const delta: Partial<Record<Dimension, number>> = {};
  for (const dim of DIMENSIONS) {
    const before = stats[dim];
    if (before > mean) {
      stats[dim] = Math.max(mean, before - amount);
    } else if (before < mean) {
      stats[dim] = Math.min(mean, before + amount);
    }
    const change = stats[dim] - before;
    if (change !== 0) {
      delta[dim] = change;
    }
  }
  return delta;
}

function getContributingSlotIds(
  slots: OracleSlot[],
  dimension: Dimension,
): string[] {
  return slots
    .filter((slot) => !slot.removed && slot.anchorDimension === dimension)
    .map((slot) => slot.id);
}

export function resolveStats(
  statsBefore: Record<Dimension, number>,
  activeSlots: OracleSlot[],
  turn: number,
): ResolutionResult {
  const statsAfter = { ...statsBefore };
  const literalDelta = applyLiteralLayer(statsAfter, activeSlots);

  const activeDimensions = getActiveDimensionSet(activeSlots);
  const factorInstances: ActiveFactorInstance[] = [];

  for (const factor of FACTORS) {
    const required = new Set(factor.requiredDimensions);
    const isActive = [...required].every((dim) => activeDimensions.has(dim));
    if (!isActive) continue;

    const contributingSlotIds: string[] = [];
    for (const dim of factor.requiredDimensions) {
      contributingSlotIds.push(...getContributingSlotIds(activeSlots, dim));
    }

    const statDelta: Partial<Record<Dimension, number>> = {};

    if (factor.effectType === 'regressToMean') {
      const amount =
        factor.regressionAmount ?? GAME_CONFIG.factorRegressionDefaultAmount;
      Object.assign(statDelta, applyRegressToMean(statsAfter, amount));
    } else if (factor.targetDimension && factor.magnitude !== undefined) {
      const dim = factor.targetDimension;
      statsAfter[dim] = clampStat(statsAfter[dim] + factor.magnitude);
      statDelta[dim] = factor.magnitude;
    }

    factorInstances.push({
      factorId: factor.id,
      turn,
      contributingSlotIds: [...new Set(contributingSlotIds)],
      statDelta,
    });
  }

  return {
    statsBefore: { ...statsBefore },
    statsAfter,
    literalDelta,
    factorInstances,
  };
}

export function isCollapsed(stats: Record<Dimension, number>): boolean {
  return DIMENSIONS.some(
    (dim) => stats[dim] <= GAME_CONFIG.collapseThreshold,
  );
}

export function determineEnding(input: {
  stats: Record<Dimension, number>;
  turn: number;
  silentTurns: number;
  totalTurnsPlayed: number;
  allSlotsEver: OracleSlot[];
  collapsed: boolean;
}): EndingType {
  const {
    stats,
    silentTurns,
    totalTurnsPlayed,
    allSlotsEver,
    collapsed,
  } = input;

  if (collapsed) {
    return 'collapse';
  }

  const silentRatio =
    totalTurnsPlayed > 0 ? silentTurns / totalTurnsPlayed : 0;
  if (silentRatio >= GAME_CONFIG.silentRatioThreshold) {
    return 'silentGod';
  }

  const removedCount = allSlotsEver.filter((slot) => slot.removed).length;
  const forgottenRatio =
    allSlotsEver.length > 0 ? removedCount / allSlotsEver.length : 0;
  if (forgottenRatio >= GAME_CONFIG.forgottenRatioThreshold) {
    return 'forgottenGod';
  }

  const allGolden = DIMENSIONS.every(
    (dim) => stats[dim] >= GAME_CONFIG.goldenAgeThreshold,
  );
  if (allGolden) {
    return 'goldenAge';
  }

  return 'decline';
}

export function addSlotFromCard(
  cardId: string,
  turn: number,
): OracleSlot {
  const card = ORACLE_CARD_MAP[cardId];
  return {
    id: createSlotId(),
    cardId,
    anchorDimension: card.anchorDimension,
    activatedTurn: turn,
    removed: false,
  };
}

export function isSilenceChoice(choice: PlayerChoice): boolean {
  return choice === 'silence';
}

export function getCardDisplayText(cardId: string, customText?: string): string {
  if (cardId === 'FREEFORM' && customText) return customText;
  return ORACLE_CARD_MAP[cardId]?.displayText ?? cardId;
}

export function pushOracleSlot(
  slots: OracleSlot[],
  newSlot: OracleSlot,
): OracleSlot[] {
  const active = slots.filter((slot) => !slot.removed);
  if (active.length < GAME_CONFIG.maxOracleSlots) {
    return [...slots, newSlot];
  }
  const [, ...rest] = active;
  return [...rest, newSlot];
}

export function addFreeformSlot(text: string, turn: number): OracleSlot {
  return {
    id: createSlotId(),
    cardId: 'FREEFORM',
    anchorDimension: 'thought',
    activatedTurn: turn,
    removed: false,
    customText: text,
  };
}
