import { canActivateCard, ORACLE_CARD_MAP } from '../game';
import { useGame } from '../context/GameContext';
import UiButton from './UiButton';
import './OracleCardDrawer.css';

export default function OracleCardDrawer() {
  const {
    mainView,
    currentCandidates,
    activeSlots,
    selectedChoice,
    freeTextInput,
    selectChoice,
    setFreeTextInput,
    confirmOracleChoice,
  } = useGame();

  if (mainView !== 'casting') return null;

  const hasFreeText = freeTextInput.trim().length > 0;
  const canConfirm = Boolean(selectedChoice) || hasFreeText;

  return (
    <section
      className="oracle-card-drawer oracle-card-drawer--expanded border-subtle"
      aria-label="神谕选择"
    >
      <div className="oracle-card-drawer__body">
        <div className="oracle-card-drawer__cards">
          {currentCandidates.map((cardId) => {
            const card = ORACLE_CARD_MAP[cardId];
            const disabled = !canActivateCard(cardId, activeSlots);
            const selected = selectedChoice === cardId;
            return (
              <button
                key={cardId}
                type="button"
                className={[
                  'oracle-card-drawer__card',
                  'gold-frame-card',
                  selected ? 'gold-frame-card--selected' : '',
                  disabled ? 'gold-frame-card--disabled' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                disabled={disabled}
                onClick={() => selectChoice(cardId)}
              >
                <span className="oracle-card-drawer__card-text">
                  {card.displayText}
                </span>
                {disabled && (
                  <span className="oracle-card-drawer__card-hint">
                    此神谕已在影响文明
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            className={[
              'oracle-card-drawer__card',
              'oracle-card-drawer__card--silence',
              'gold-frame-card',
              selectedChoice === 'silence' ? 'gold-frame-card--selected' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            disabled={hasFreeText}
            onClick={() => selectChoice('silence')}
          >
            <span className="oracle-card-drawer__card-text">保持沉默</span>
          </button>
        </div>
        <UiButton
          className="ui-button--compact"
          disabled={!canConfirm}
          onClick={confirmOracleChoice}
        >
          确认
        </UiButton>
      </div>
      <div className="oracle-card-drawer__input-row">
        <input
          type="text"
          className="oracle-card-drawer__input"
          placeholder="以文字施谕……"
          value={freeTextInput}
          onChange={(e) => setFreeTextInput(e.target.value)}
          disabled={Boolean(selectedChoice)}
        />
      </div>
    </section>
  );
}
