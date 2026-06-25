import { useGame } from '../context/GameContext';
import './OracleSlotsPanel.css';

const SLOT_COUNT = 4;

export default function OracleSlotsPanel() {
  const { activeOracleWindow, cyclePhase } = useGame();

  const showSlots =
    cyclePhase !== 'opening' || activeOracleWindow.length > 0;

  const slots = Array.from({ length: SLOT_COUNT }, (_, index) => {
    return activeOracleWindow[index] ?? null;
  });

  return (
    <footer className="oracle-slots-panel border-subtle">
      {slots.map((seed, index) => (
        <div
          key={seed?.id ?? `empty-${index}`}
          className={[
            'oracle-slots-panel__card',
            seed ? '' : 'oracle-slots-panel__card--empty',
            !showSlots && !seed ? 'oracle-slots-panel__card--hidden' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {seed ? (
            <>
              <span className="oracle-slots-panel__sigil" aria-hidden="true">
                ✶
              </span>
              <span className="oracle-slots-panel__brand font-title">神谕</span>
              <span className="oracle-slots-panel__label">
                {seed.oracle_text}
              </span>
            </>
          ) : (
            <>
              <span className="oracle-slots-panel__sigil" aria-hidden="true">
                ◇
              </span>
              <span className="oracle-slots-panel__brand font-title">空槛</span>
              <span className="oracle-slots-panel__label oracle-slots-panel__label--muted">
                —
              </span>
            </>
          )}
        </div>
      ))}
    </footer>
  );
}
