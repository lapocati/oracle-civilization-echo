import { useState } from 'react';
import { useGame } from '../context/GameContext';
import {
  FREEFORM_ORACLE_MAX_LENGTH,
  isValidFreeOracleInput,
} from '@shared/engine/oracleInput';
import UiButton from './UiButton';
import ProcessingIndicator from './ProcessingIndicator';
import './OracleCardDrawer.css';

export default function OracleCardDrawer() {
  const {
    mainView,
    cyclePhase,
    candidateCards,
    selectedChoice,
    freeTextInput,
    selectChoice,
    clearChoiceForFreeInput,
    setFreeTextInput,
    confirmOracleChoice,
  } = useGame();

  if (mainView !== 'casting') return null;

  const [inputFocused, setInputFocused] = useState(false);

  const isProcessing = cyclePhase === 'processing';
  const hasFreeText = freeTextInput.trim().length > 0;
  const freeInputValid = !hasFreeText || isValidFreeOracleInput(freeTextInput);
  const hasCardSelection = Boolean(selectedChoice);
  const canConfirm =
    !isProcessing && (Boolean(selectedChoice) || (hasFreeText && freeInputValid));
  const inputActive = !selectedChoice && (inputFocused || hasFreeText);

  return (
    <section
      className="oracle-card-drawer oracle-card-drawer--expanded border-subtle"
      aria-label="神谕选择"
    >
      <ProcessingIndicator />
      <div className="oracle-card-drawer__body">
        <div className="oracle-card-drawer__cards">
          {candidateCards.map((card) => {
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
                  isProcessing ? 'gold-frame-card--disabled' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                disabled={isProcessing}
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
              isProcessing ? 'gold-frame-card--disabled' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            disabled={isProcessing || hasFreeText}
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
            disabled={isProcessing}
          />
        </div>
      </div>
    </section>
  );
}
