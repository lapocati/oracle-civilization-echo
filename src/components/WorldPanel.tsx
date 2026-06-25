import { useGame } from '../context/GameContext';
import bgVillage from '@assets/backgrounds/bg-village.png';
import './WorldPanel.css';

function hideBrokenImage(event: React.SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.dataset.hidden = 'true';
}

export default function WorldPanel() {
  const { currentEvents, cyclePhase, eventsReady } = useGame();

  const showEvents =
    cyclePhase === 'awaiting_oracle' ||
    (cyclePhase === 'processing' && eventsReady);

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
      {showEvents && currentEvents.length > 0 && (
        <div className="world-panel__events">
          <p className="world-panel__event-line">
            {currentEvents[0]?.summary ?? ''}
          </p>
          <p className="world-panel__event-line">
            {currentEvents[1]?.summary ?? ''}
          </p>
        </div>
      )}
    </section>
  );
}
