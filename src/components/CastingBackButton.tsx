import { useEffect, useState } from 'react';
import { useGame } from '../context/GameContext';
import { usePresenceTransition } from '../hooks/usePresenceTransition';
import './CastingBackButton.css';

export default function CastingBackButton() {
  const { isCastingVisible, isCastingActive, castingUi, closeCasting } =
    useGame();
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

  if (!mounted) return null;

  const visible = revealed && shouldShow;

  return (
    <button
      type="button"
      className={[
        'casting-back-button',
        visible ? 'casting-back-button--visible' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={closeCasting}
      disabled={!isCastingActive}
    >
      ← 返回
    </button>
  );
}
