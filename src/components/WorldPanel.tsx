import { useGame } from '../context/GameContext';
import bgVillage from '@assets/backgrounds/bg-village.png';
import './WorldPanel.css';

function hideBrokenImage(event: React.SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.dataset.hidden = 'true';
}

export default function WorldPanel() {
  const { currentEvents, autoRevealing, revealedSteps } = useGame();

  const showEvents =
    !autoRevealing ||
    revealedSteps.has('events');

  return (
    <section className="world-panel">
      <div className="world-panel__bg">
        <div className="world-panel__bg-placeholder" />
        <img
          src={bgVillage}
          alt=""
          className="world-panel__bg-img"
          onError={hideBrokenImage}
        />
      </div>
      {showEvents && (
        <div
          className={`world-panel__events ${autoRevealing && revealedSteps.has('events') ? 'world-panel__events--reveal' : ''}`}
        >
          <p className="world-panel__event-line">{currentEvents[0]}</p>
          <p className="world-panel__event-line">{currentEvents[1]}</p>
        </div>
      )}
    </section>
  );
}
