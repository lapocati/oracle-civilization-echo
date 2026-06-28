import { useEffect, useRef } from 'react';
import { useGame } from '../context/GameContext';
import WorldBackground from './WorldBackground';
import EventNarrativeLine from './EventNarrativeLine';
import CivilizationScrollVideo from './CivilizationScrollVideo';
import './WorldPanel.css';

export default function WorldPanel() {
  const { causalNarrativeHistory, cyclePhase } = useGame();
  const scrollRef = useRef<HTMLDivElement>(null);
  const prevLengthRef = useRef(0);
  const batchStartRef = useRef(0);

  const lines = causalNarrativeHistory;
  const showContent = cyclePhase !== 'opening' && lines.length > 0;

  if (lines.length > prevLengthRef.current) {
    batchStartRef.current = prevLengthRef.current;
    prevLengthRef.current = lines.length;
  } else if (lines.length < prevLengthRef.current) {
    batchStartRef.current = 0;
    prevLengthRef.current = lines.length;
  }

  const batchStart = batchStartRef.current;

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [lines.length, lines[lines.length - 1]]);

  return (
    <section className="world-panel">
      <div className="world-panel__bg">
        <WorldBackground />
      </div>
      {showContent && lines.length > 0 && (
        <div
          ref={scrollRef}
          className="world-panel__narrative scroll-subtle"
          aria-live="polite"
        >
          {lines.map((text, index) => (
            <EventNarrativeLine
              key={`causal-${index}`}
              text={text}
              staggerIndex={Math.max(0, index - batchStart)}
            />
          ))}
        </div>
      )}
      <CivilizationScrollVideo />
    </section>
  );
}
