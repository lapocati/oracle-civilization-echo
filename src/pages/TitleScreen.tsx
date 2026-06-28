import { useCallback, useState } from 'react';
import oracleReference from '@assets/oracle/oracle-reference.png';
import AltarOracleButton from '../components/AltarOracleButton';
import QuickStartGuideModal from '../components/QuickStartGuideModal';
import { useGame } from '../context/GameContext';
import './TitleScreen.css';

const RUNE_COUNT = 5;

export default function TitleScreen() {
  const { startGame } = useGame();
  const [exiting, setExiting] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  const handleStart = useCallback(() => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      startGame();
    }, 1000);
  }, [exiting, startGame]);

  return (
    <div className={`title-screen${exiting ? ' title-screen--exiting' : ''}`}>
      <div className="title-screen__portrait" aria-hidden="true">
        <div className="title-screen__halo" />
        <img
          src={oracleReference}
          alt=""
          className="title-screen__portrait-img"
        />
        <div className="title-screen__vignette" />
      </div>

      <div className="title-screen__divider" aria-hidden="true">
        <span className="title-screen__sigil" />
      </div>

      <div className="title-screen__content">
        <h1 className="title-screen__heading">
          <span className="title-screen__brand-en font-title">ORACLE</span>
          <span className="title-screen__brand-zh font-chronicle">文明回声</span>
        </h1>
        <p className="title-screen__tagline font-chronicle">
          你所说的话，将在文明中回响。
        </p>
        <div className="title-screen__cta">
          <AltarOracleButton
            onClick={handleStart}
            label="开始"
            disabled={exiting}
          />
          <button
            type="button"
            className="title-screen__guide-trigger"
            onClick={() => setGuideOpen(true)}
            disabled={exiting}
            aria-haspopup="dialog"
          >
            快速了解（?）
          </button>
        </div>
      </div>

      {guideOpen ? (
        <QuickStartGuideModal onClose={() => setGuideOpen(false)} />
      ) : null}

      <div className="title-screen__runes" aria-hidden="true">
        {Array.from({ length: RUNE_COUNT }, (_, i) => (
          <span
            key={i}
            className={`title-screen__rune title-screen__rune--${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
