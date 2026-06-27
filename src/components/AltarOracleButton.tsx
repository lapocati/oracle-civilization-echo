import { useCallback, useRef, useState } from 'react';
import './AltarOracleButton.css';

type AltarOracleButtonProps = {
  onClick: () => void;
  label?: string;
  disabled?: boolean;
};

export default function AltarOracleButton({
  onClick,
  label = '降下神谕',
  disabled = false,
}: AltarOracleButtonProps) {
  const [ripple, setRipple] = useState(false);
  const [stamping, setStamping] = useState(false);
  const stampTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rippleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleClick = useCallback(() => {
    if (disabled) return;

    if (stampTimerRef.current) clearTimeout(stampTimerRef.current);
    if (rippleTimerRef.current) clearTimeout(rippleTimerRef.current);

    setStamping(true);
    setRipple(true);
    onClick();

    stampTimerRef.current = setTimeout(() => setStamping(false), 220);
    rippleTimerRef.current = setTimeout(() => setRipple(false), 1200);
  }, [disabled, onClick]);

  return (
    <button
      type="button"
      className={`altar-oracle-button${stamping ? ' altar-oracle-button--stamping' : ''}${
        ripple ? ' altar-oracle-button--ripple' : ''
      }${disabled ? ' altar-oracle-button--disabled' : ''}`}
      onClick={handleClick}
      disabled={disabled}
    >
      <span className="altar-oracle-button__line" aria-hidden="true" />
      <span className="altar-oracle-button__label">
        <span className="altar-oracle-button__sigil" aria-hidden="true">
          ◇
        </span>
        <span className="altar-oracle-button__text">{label}</span>
        <span className="altar-oracle-button__sigil" aria-hidden="true">
          ◇
        </span>
      </span>
      <span className="altar-oracle-button__line" aria-hidden="true" />
      <span className="altar-oracle-button__ring" aria-hidden="true" />
    </button>
  );
}
