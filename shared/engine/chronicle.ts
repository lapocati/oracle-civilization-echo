import { toChineseNumeral } from './chineseNumeral.js';

export const CHRONICLE_PREFIX_RE = /^第[零一二三四五六七八九十百\d]+纪元，/;

export function chroniclePrefix(roundNumber: number): string {
  return `第${toChineseNumeral(roundNumber)}纪元，`;
}

export function formatChronicleText(roundNumber: number, suffix: string): string {
  const prefix = chroniclePrefix(roundNumber);
  const maxSuffixLen = 30 - prefix.length;
  const trimmed = suffix.replace(CHRONICLE_PREFIX_RE, '').slice(0, Math.max(0, maxSuffixLen));
  return `${prefix}${trimmed}`;
}

export function isValidChronicleText(text: string): boolean {
  if (!CHRONICLE_PREFIX_RE.test(text)) return false;
  return text.length <= 30;
}

export function validateChronicleText(text: string): string {
  if (!CHRONICLE_PREFIX_RE.test(text)) {
    throw new Error(`Chronicle must start with "第x纪元，": ${text}`);
  }
  if (text.length > 30) {
    throw new Error(`Chronicle exceeds 30 chars: ${text}`);
  }
  return text;
}
