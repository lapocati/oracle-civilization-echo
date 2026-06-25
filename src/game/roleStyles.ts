import type { CharacterRole } from './uiTypes';

export const ROLE_LABELS: Record<CharacterRole, string> = {
  farmer: '农夫',
  scholar: '学者',
  warrior: '战士',
  priest: '祭司',
  ruler: '执政者',
  merchant: '商人',
};

export const ROLE_BORDER_COLORS: Record<CharacterRole, string> = {
  farmer: '#B8860B',
  scholar: '#4A6FA5',
  warrior: '#8B4513',
  priest: '#E8E4D9',
  ruler: '#4A4A4A',
  merchant: '#C8A96B',
};

export const SILENCE_PLAYER_LABEL = '保持沉默';
