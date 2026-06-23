import { useLayoutEffect, useRef } from 'react';
import { debugLog } from '../debug/layoutProbe';
import './VillagerPanel.css';

const VILLAGERS = [
  {
    role: 'Farmer',
    quote: 'The harvest grows weaker.',
    borderColor: '#B8860B',
  },
  {
    role: 'Priest',
    quote: 'The rites feel heavier each dawn.',
    borderColor: '#E8E4D9',
  },
  {
    role: 'Scholar',
    quote: 'The old texts offer no answers.',
    borderColor: '#4A6FA5',
  },
] as const;

function VillagerAvatar({ borderColor }: { borderColor: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className="villager-panel__avatar"
      aria-hidden="true"
    >
      <circle
        cx="24"
        cy="24"
        r="23"
        fill="#080808"
        stroke={borderColor}
        strokeWidth="1"
      />
      <ellipse cx="24" cy="18" rx="8" ry="9" fill="#666666" opacity="0.5" />
      <path
        d="M12 42c2-8 8-12 12-12s10 4 12 12"
        fill="#666666"
        opacity="0.4"
      />
    </svg>
  );
}

export default function VillagerPanel() {
  const panelRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    // #region agent log
    debugLog(
      'VillagerPanel.tsx:probeLayout',
      'villager panel probe',
      {
        svgCount: panel.querySelectorAll('svg.villager-panel__avatar').length,
        imgCount: panel.querySelectorAll('img').length,
      },
      'D',
    );
    // #endregion
  }, []);

  return (
    <aside className="villager-panel border-subtle" ref={panelRef}>
      {VILLAGERS.map((villager) => (
        <article key={villager.role} className="villager-panel__card">
          <VillagerAvatar borderColor={villager.borderColor} />
          <h3 className="villager-panel__role font-title">{villager.role}</h3>
          <p className="villager-panel__quote">&ldquo;{villager.quote}&rdquo;</p>
        </article>
      ))}
    </aside>
  );
}
