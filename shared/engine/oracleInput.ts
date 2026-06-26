/** 自由输入神谕：有效汉字至少 2 个，且不能为纯标点/数字 */
const CJK_RE = /\p{Script=Han}/u;

export const FREEFORM_ORACLE_MAX_LENGTH = 9;

export function countCjkChars(text: string): number {
  return [...text].filter((ch) => CJK_RE.test(ch)).length;
}

export function isValidFreeOracleInput(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (trimmed.length > FREEFORM_ORACLE_MAX_LENGTH) return false;
  if (countCjkChars(trimmed) < 2) return false;
  const withoutCjk = trimmed.replace(/\p{Script=Han}/gu, '').replace(/\s/g, '');
  if (withoutCjk.length > 0 && countCjkChars(trimmed) === 0) return false;
  if (/^[\d\p{P}\p{S}]+$/u.test(trimmed)) return false;
  return true;
}

export const ORACLE_TEXT_LEAK_PATTERNS = [
  '标准化后的神谕文本',
  '保持原文的核心意图',
  '仅做措辞规范化',
];

export function isLeakedOracleText(text: string): boolean {
  return ORACLE_TEXT_LEAK_PATTERNS.some((p) => text.includes(p));
}
