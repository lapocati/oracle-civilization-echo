import { useEffect, useState } from 'react';
import { useGame } from '../context/GameContext';
import { usePresenceTransition } from '../hooks/usePresenceTransition';
import './DimOverlay.css';

export default function DimOverlay() {
  const { isCastingVisible, castingUi } = useGame();
  const { mounted } = usePresenceTransition(isCastingVisible);
  const [revealed, setRevealed] = useState(false);

  const shouldShow = castingUi === 'opening' || castingUi === 'open';

  useEffect(() => {
    if (!shouldShow) {
      setRevealed(false);
      return;
    }
    setRevealed(false);
    let raf = 0;
    raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => setRevealed(true));
    });
    return () => cancelAnimationFrame(raf);
  }, [shouldShow]);

  const visible = revealed && shouldShow;

  if (!mounted) return null;

  return (
    <div
      className={[
        'dim-overlay',
        visible ? 'dim-overlay--visible' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-hidden="true"
    />
  );
}
