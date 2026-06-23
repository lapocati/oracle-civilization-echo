import { useLayoutEffect, useRef } from 'react';
import { debugLog } from '../debug/layoutProbe';
import './OracleSlotsPanel.css';

const SLOTS = [
  { sigil: '✶', label: 'HELP THE WEAK' },
  { sigil: '☉', label: 'HONOR ANCESTORS' },
  { sigil: '◈', label: 'SEEK KNOWLEDGE' },
  { sigil: '✠', label: 'REJECT VIOLENCE' },
] as const;

export default function OracleSlotsPanel() {
  const footerRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;

    const firstCard = footer.querySelector('.oracle-slots-panel__card');
    const sigil = footer.querySelector('.oracle-slots-panel__sigil');
    const brand = footer.querySelector('.oracle-slots-panel__brand');
    const computed = firstCard
      ? window.getComputedStyle(firstCard)
      : null;

    // #region agent log
    debugLog(
      'OracleSlotsPanel.tsx:probeLayout',
      'oracle slots style probe',
      {
        cardCount: footer.querySelectorAll('.oracle-slots-panel__card').length,
        sigilText: sigil?.textContent ?? null,
        brandText: brand?.textContent ?? null,
        borderRadius: computed?.borderRadius ?? null,
        borderWidth: computed?.borderWidth ?? null,
        hasBefore: computed
          ? window.getComputedStyle(firstCard!, '::before').content
          : null,
      },
      'D',
    );
    // #endregion
  }, []);

  return (
    <footer className="oracle-slots-panel border-subtle" ref={footerRef}>
      {SLOTS.map((slot) => (
        <div key={slot.label} className="oracle-slots-panel__card">
          <span className="oracle-slots-panel__sigil">{slot.sigil}</span>
          <span className="oracle-slots-panel__brand font-title">ORACLE</span>
          <span className="oracle-slots-panel__label font-title">{slot.label}</span>
        </div>
      ))}
    </footer>
  );
}
