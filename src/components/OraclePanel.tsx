import { useLayoutEffect, useRef } from 'react';
import oraclePortrait from '@assets/oracle/oracle-portrait-ui.png';

import { useGame } from '../context/GameContext';

import OracleSpeechStrip from './OracleSpeechStrip';

import './OraclePanel.css';

function hideBrokenImage(event: React.SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.dataset.hidden = 'true';
}

export default function OraclePanel() {
  const { oracleVisualState, isCastingVisible } = useGame();
  const panelRef = useRef<HTMLElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const updatePortraitLayout = () => {
      const panel = panelRef.current;
      const wrap = wrapRef.current;
      const stripAnchor = stripRef.current;
      const restartBtn = document.querySelector('.game-top-bar__action--right');
      if (!panel || !wrap || !restartBtn) return;

      const topY = restartBtn.getBoundingClientRect().top;
      const panelRect = panel.getBoundingClientRect();
      const stripRect = stripAnchor?.getBoundingClientRect();
      const bottomY =
        stripRect && stripRect.height > 0 ? stripRect.top : panelRect.bottom;
      const height = Math.max(0, bottomY - topY);
      const right = window.innerWidth - panelRect.right;

      wrap.style.setProperty('--portrait-top', `${topY}px`);
      wrap.style.setProperty('--portrait-height', `${height}px`);
      wrap.style.setProperty('--portrait-right', `${right}px`);
    };

    updatePortraitLayout();

    const observer = new ResizeObserver(updatePortraitLayout);
    if (panelRef.current) observer.observe(panelRef.current);
    if (stripRef.current) observer.observe(stripRef.current);

    window.addEventListener('resize', updatePortraitLayout);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updatePortraitLayout);
    };
  }, []);

  return (
    <aside
      ref={panelRef}
      className={[
        'oracle-panel',
        'border-subtle',
        `oracle-panel--${oracleVisualState}`,
        isCastingVisible ? 'oracle-panel--spotlight' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div ref={wrapRef} className="oracle-panel__portrait-wrap">
        <img
          src={oraclePortrait}
          alt=""
          className="oracle-panel__portrait"
          onError={hideBrokenImage}
        />
        <div className="oracle-panel__life" aria-hidden="true">
          <svg
            className="oracle-panel__halo"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <ellipse
              cx="50"
              cy="50"
              rx="46"
              ry="38"
              fill="none"
              stroke="var(--color-gold-primary)"
              strokeWidth="0.6"
              opacity="0.55"
            />
          </svg>
          <span className="oracle-panel__sparkle oracle-panel__sparkle--a" />
          <span className="oracle-panel__sparkle oracle-panel__sparkle--b" />
          <span className="oracle-panel__sparkle oracle-panel__sparkle--c" />
          <span className="oracle-panel__sigil oracle-panel__sigil--a">◇</span>
          <span className="oracle-panel__sigil oracle-panel__sigil--b">☆</span>
          <span className="oracle-panel__sigil oracle-panel__sigil--c">◇</span>
          <span className="oracle-panel__glint" />
        </div>
      </div>
      <div ref={stripRef} className="oracle-panel__strip-anchor">
        <OracleSpeechStrip />
      </div>
    </aside>
  );
}
