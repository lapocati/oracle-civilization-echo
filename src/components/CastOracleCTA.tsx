import { useGame } from '../context/GameContext';
import AltarOracleButton from './AltarOracleButton';
import './CastOracleCTA.css';

export default function CastOracleCTA() {
  const { castingUi, isCastingVisible, cyclePhase, openCasting } = useGame();

  if (cyclePhase !== 'awaiting_oracle') return null;

  return (
    <div
      className={[
        'cast-oracle-cta',
        isCastingVisible ? 'cast-oracle-cta--hidden' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <AltarOracleButton
        onClick={openCasting}
        disabled={castingUi !== 'closed'}
      />
    </div>
  );
}
