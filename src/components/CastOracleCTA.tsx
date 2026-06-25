import { useGame } from '../context/GameContext';
import UiButton from './UiButton';
import './CastOracleCTA.css';

export default function CastOracleCTA() {
  const { mainView, cyclePhase, openCasting } = useGame();

  if (mainView !== 'idle' || cyclePhase !== 'awaiting_oracle') return null;

  return (
    <div className="cast-oracle-cta">
      <UiButton className="ui-button--compact" onClick={openCasting}>
        施放神谕
      </UiButton>
    </div>
  );
}
