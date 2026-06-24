import { useGame } from '../context/GameContext';
import './CastingBackButton.css';

export default function CastingBackButton() {
  const { mainView, closeCasting } = useGame();

  if (mainView !== 'casting') return null;

  return (
    <button
      type="button"
      className="casting-back-button"
      onClick={closeCasting}
    >
      ← 返回
    </button>
  );
}
