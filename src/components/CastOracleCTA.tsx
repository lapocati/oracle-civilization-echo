import { useGame } from '../context/GameContext';
import UiButton from './UiButton';
import './CastOracleCTA.css';

export default function CastOracleCTA() {
  const { mainView, autoRevealing, openCasting } = useGame();

  if (mainView !== 'idle' || autoRevealing) return null;

  return (
    <div className="cast-oracle-cta">
      <UiButton className="ui-button--compact" onClick={openCasting}>
        施放神谕
      </UiButton>
    </div>
  );
}
