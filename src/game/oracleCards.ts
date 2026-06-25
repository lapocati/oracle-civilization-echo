import type { OracleCardDefinition } from './uiTypes';

export const ORACLE_CARDS: OracleCardDefinition[] = [
  { id: 'H1', displayText: '不满的声音变少了', anchorDimension: 'happiness' },
  { id: 'H2', displayText: '幸福感集中爆发', anchorDimension: 'happiness' },
  { id: 'H3', displayText: '人们不再谈论痛苦', anchorDimension: 'happiness' },
  { id: 'S1', displayText: '死亡很快被遗忘', anchorDimension: 'survival' },
  { id: 'S2', displayText: '边界动荡变少', anchorDimension: 'survival' },
  { id: 'S3', displayText: '资源焦虑减少', anchorDimension: 'survival' },
  { id: 'O1', displayText: '人们的举止更加统一', anchorDimension: 'order' },
  { id: 'O2', displayText: '纷争很容易消散', anchorDimension: 'order' },
  { id: 'O3', displayText: '违规者越来越少', anchorDimension: 'order' },
  { id: 'I1', displayText: '街头出现新的说法', anchorDimension: 'thought' },
  { id: 'I2', displayText: '同一事件出现分歧观点', anchorDimension: 'thought' },
  { id: 'I3', displayText: '有人开始质疑真理', anchorDimension: 'thought' },
];

export const ORACLE_CARD_MAP = Object.fromEntries(
  ORACLE_CARDS.map((card) => [card.id, card]),
) as Record<string, OracleCardDefinition>;
