import { useEffect, useRef } from 'react';
import { useGame } from '../context/GameContext';
import bgVillage from '@assets/backgrounds/bg-village.png';
import './WorldPanel.css';

function hideBrokenImage(event: React.SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.dataset.hidden = 'true';
}

export default function WorldPanel() {
  const { causalNarrativeHistory, currentEvents, cyclePhase, eventsReady } =
    useGame();
  const scrollRef = useRef<HTMLDivElement>(null);

  const showContent =
    cyclePhase === 'awaiting_oracle' ||
    (cyclePhase === 'processing' && eventsReady);

  const processingPlaceholders =
    cyclePhase === 'processing' && eventsReady
      ? currentEvents
          .map((e) => e.causal_narrative ?? e.summary)
          .filter(Boolean)
      : [];

  const lines =
    causalNarrativeHistory.length > 0
      ? causalNarrativeHistory
      : processingPlaceholders;

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [lines.length, lines[lines.length - 1]]);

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
      {showContent && lines.length > 0 && (
        <div
          ref={scrollRef}
          className="world-panel__narrative border-subtle"
          aria-live="polite"
        >
          {lines.map((text, index) => (
            <p key={`causal-${index}`} className="world-panel__event-line font-chronicle">
              {text}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
