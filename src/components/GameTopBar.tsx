import { useGame } from '../context/GameContext';
import './GameTopBar.css';

export default function GameTopBar() {
  const { openStatusPanel, openRestartConfirm } = useGame();

  return (
    <header className="game-top-bar border-subtle">
      <button
        type="button"
        className="game-top-bar__action"
        onClick={openStatusPanel}
      >
        状态面板
      </button>
      <div className="game-top-bar__center" aria-hidden="true" />
      <button
        type="button"
        className="game-top-bar__action game-top-bar__action--right"
        onClick={openRestartConfirm}
      >
        重启世界
      </button>
    </header>
  );
}
