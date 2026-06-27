import { useEffect, useState } from 'react';
import { useGame } from '../context/GameContext';
import {
  FREEFORM_ORACLE_MAX_LENGTH,
  isValidFreeOracleInput,
} from '@shared/engine/oracleInput';
import { usePresenceTransition } from '../hooks/usePresenceTransition';
import UiButton from './UiButton';
import ProcessingIndicator from './ProcessingIndicator';
import './OracleCardDrawer.css';

export default function OracleCardDrawer() {
  const {
    isCastingVisible,
    isCastingActive,
    castingUi,
    cyclePhase,
    candidateCards,
    selectedChoice,
    freeTextInput,
    selectChoice,
    clearChoiceForFreeInput,
    setFreeTextInput,
    confirmOracleChoice,
  } = useGame();

  const { mounted } = usePresenceTransition(isCastingVisible);
  const [inputFocused, setInputFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const shouldExpand = castingUi === 'opening' || castingUi === 'open';

  useEffect(() => {
    if (!shouldExpand) {
      setRevealed(false);
      return;
    }
    setRevealed(false);
    let raf = 0;
    raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => setRevealed(true));
    });
    return () => cancelAnimationFrame(raf);
  }, [shouldExpand]);

  const isExpanded = revealed && shouldExpand;

  if (!mounted) return null;

  const isProcessing = cyclePhase === 'processing';
  const hasFreeText = freeTextInput.trim().length > 0;
  const freeInputValid = !hasFreeText || isValidFreeOracleInput(freeTextInput);
  const hasCardSelection = Boolean(selectedChoice);
  const canConfirm =
    isCastingActive &&
    !isProcessing &&
    (Boolean(selectedChoice) || (hasFreeText && freeInputValid));
  const inputActive = !selectedChoice && (inputFocused || hasFreeText);
  const showCards = castingUi === 'open';

  return (
    <section
      className={[
        'oracle-card-drawer',
        'oracle-card-drawer--expanded',
        'border-subtle',
        isExpanded ? 'oracle-card-drawer--open' : '',
        isCastingActive ? '' : 'oracle-card-drawer--inactive',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label="神谕选择"
      aria-hidden={!isCastingActive}
    >
      <ProcessingIndicator />
      <div className="oracle-card-drawer__body">
        <div className="oracle-card-drawer__cards">
          {candidateCards.map((card, index) => {
            const selected = selectedChoice === card.id;
            return (
              <button
                key={card.id}
                type="button"
                className={[
                  'oracle-card-drawer__card',
                  'gold-frame-card',
                  selected ? 'gold-frame-card--selected' : '',
                  hasCardSelection && !selected
                    ? 'oracle-card-drawer__card--dimmed'
                    : '',
                  isProcessing || !isCastingActive
                    ? 'gold-frame-card--disabled'
                    : '',
                  showCards ? 'oracle-card-drawer__card--revealed' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{ '--card-i': index } as React.CSSProperties}
                disabled={isProcessing || !isCastingActive}
                onClick={() => selectChoice(card.id)}
              >
                <span className="oracle-card-drawer__card-text">
                  {card.displayText}
                </span>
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
              hasCardSelection && selectedChoice !== 'silence'
                ? 'oracle-card-drawer__card--dimmed'
                : '',
              isProcessing || !isCastingActive
                ? 'gold-frame-card--disabled'
                : '',
              showCards ? 'oracle-card-drawer__card--revealed' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            style={
              { '--card-i': candidateCards.length } as React.CSSProperties
            }
            disabled={isProcessing || !isCastingActive || hasFreeText}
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
        <div
          className={[
            'gold-frame-field',
            inputActive ? 'gold-frame-field--active' : '',
            hasFreeText && !freeInputValid ? 'gold-frame-field--invalid' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <input
            type="text"
            className="oracle-card-drawer__input"
            placeholder="以文字施谕（不超过9字）……"
            maxLength={FREEFORM_ORACLE_MAX_LENGTH}
            value={freeTextInput}
            onChange={(e) => setFreeTextInput(e.target.value)}
            onFocus={() => {
              clearChoiceForFreeInput();
              setInputFocused(true);
            }}
            onBlur={() => setInputFocused(false)}
            disabled={isProcessing || !isCastingActive}
          />
        </div>
      </div>
    </section>
  );
}
