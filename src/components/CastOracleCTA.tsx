import { useGame } from '../context/GameContext';
import AltarOracleButton from './AltarOracleButton';
import './CastOracleCTA.css';

export default function CastOracleCTA() {
  const { mainView, cyclePhase, openCasting } = useGame();

  if (mainView !== 'idle' || cyclePhase !== 'awaiting_oracle') return null;

  return (
    <div className="cast-oracle-cta">
      <AltarOracleButton onClick={openCasting} />
    </div>
  );
}
