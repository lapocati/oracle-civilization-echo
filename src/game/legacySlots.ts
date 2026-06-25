/**
 * @deprecated Legacy mock UI slot helpers — kept until Phase 3 GameContext migration.
 */
import { GAME_CONFIG } from './config';
import { ORACLE_CARD_MAP } from './oracleCards';
import type { OracleSlot, PlayerChoice } from './uiTypes';

let slotCounter = 0;

export function createSlotId(): string {
  slotCounter += 1;
  return `slot-${slotCounter}`;
}

export function resetSlotCounter(): void {
  slotCounter = 0;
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

export function getCardDisplayText(cardId: string, customText?: string): string {
  if (cardId === 'FREEFORM' && customText) return customText;
  return ORACLE_CARD_MAP[cardId]?.displayText ?? cardId;
}

export function isSilenceChoice(choice: PlayerChoice): boolean {
  return choice === 'silence';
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

export function addSlotFromCard(cardId: string, turn: number): OracleSlot {
  const card = ORACLE_CARD_MAP[cardId];
  return {
    id: createSlotId(),
    cardId,
    anchorDimension: card.anchorDimension,
    activatedTurn: turn,
    removed: false,
  };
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
