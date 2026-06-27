export const CASTING_TRANSITION_MS = 1000;
export const ALTAR_STAMP_DELAY_MS = 220;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Casting mode enter/exit — always animate; this is core UX, not decorative motion. */
export function getCastingTransitionMs(): number {
  return CASTING_TRANSITION_MS;
}

export function getAltarStampDelayMs(): number {
  return ALTAR_STAMP_DELAY_MS;
}
