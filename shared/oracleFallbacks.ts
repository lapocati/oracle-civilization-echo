/** PRD §9 — API 抖动/超时兜底文案 */

export const ORACLE_FALLBACK_SPEECHES: readonly string[] = [
  '见证者，时间的回声暂时沉默。请稍候，我会继续倾听。',
  '历史的书写遇到了阻碍。但你的意志，我仍记得。',
  '文明在低语中停顿了一瞬。请再给我一点时间。',
  '见证者，神谕的通道暂时受阻。世界仍在，我也在。',
  '有些声音需要更久才能抵达。请耐心等待。',
] as const;

export function pickRandomFallback(): string {
  const idx = Math.floor(Math.random() * ORACLE_FALLBACK_SPEECHES.length);
  return ORACLE_FALLBACK_SPEECHES[idx] ?? ORACLE_FALLBACK_SPEECHES[0];
}
