import { useEffect, useState } from 'react';
import { getCastingTransitionMs } from '../constants/castingTransition';

export type PresencePhase = 'hidden' | 'enter' | 'shown' | 'exit';

export function usePresenceTransition(
  visible: boolean,
  durationMs = getCastingTransitionMs(),
): {
  mounted: boolean;
  phase: PresencePhase;
  isShown: boolean;
} {
  const [mounted, setMounted] = useState(visible);
  const [phase, setPhase] = useState<PresencePhase>(
    visible ? 'shown' : 'hidden',
  );

  useEffect(() => {
    if (visible) {
      setMounted(true);
      if (durationMs <= 0) {
        setPhase('shown');
        return;
      }
      setPhase('enter');
      let enterRaf = 0;
      enterRaf = requestAnimationFrame(() => {
        enterRaf = requestAnimationFrame(() => setPhase('shown'));
      });
      return () => cancelAnimationFrame(enterRaf);
    }

    setPhase('exit');
    if (durationMs <= 0) {
      setMounted(false);
      setPhase('hidden');
      return;
    }

    const timer = window.setTimeout(() => {
      setMounted(false);
      setPhase('hidden');
    }, durationMs);

    return () => window.clearTimeout(timer);
  }, [visible, durationMs]);

  return {
    mounted,
    phase,
    isShown: phase === 'shown',
  };
}
