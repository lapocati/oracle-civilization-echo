import { getCardDisplayText } from '../game';
import { useGame } from '../context/GameContext';
import './OracleSlotsPanel.css';

const SLOT_COUNT = 4;

export default function OracleSlotsPanel() {
  const { activeSlots, autoRevealing, revealedSteps } = useGame();
  const filled = activeSlots.filter((slot) => !slot.removed);

  const showSlots =
    !autoRevealing || revealedSteps.has('slots') || filled.length > 0;

  const slots = Array.from({ length: SLOT_COUNT }, (_, index) => {
    return filled[index] ?? null;
  });

  return (
    <footer
      className={`oracle-slots-panel border-subtle ${autoRevealing && revealedSteps.has('slots') ? 'oracle-slots-panel--reveal' : ''}`}
    >
      {slots.map((slot, index) => (
        <div
          key={slot?.id ?? `empty-${index}`}
          className={[
            'oracle-slots-panel__card',
            slot ? '' : 'oracle-slots-panel__card--empty',
            !showSlots && !slot ? 'oracle-slots-panel__card--hidden' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {slot ? (
            <>
              <span className="oracle-slots-panel__sigil" aria-hidden="true">
                ✶
              </span>
              <span className="oracle-slots-panel__brand font-title">神谕</span>
              <span className="oracle-slots-panel__label">
                {getCardDisplayText(slot.cardId, slot.customText)}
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
