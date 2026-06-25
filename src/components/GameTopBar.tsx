import { useGame } from '../context/GameContext';
import './GameTopBar.css';

export default function GameTopBar() {
  const { openStatusPanel, openRestartConfirm, statusSnapshot } = useGame();
  const maturity = statusSnapshot.worldMaturity;

  return (
    <header className="game-top-bar border-subtle">
      <div className="game-top-bar__left">
        <button
          type="button"
          className="game-top-bar__action"
          onClick={openStatusPanel}
        >
          状态面板
        </button>
        {maturity ? (
          <span className="game-top-bar__maturity">
            世界成熟度 · {maturity.overall}% · {maturity.stage}
          </span>
        ) : null}
      </div>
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
