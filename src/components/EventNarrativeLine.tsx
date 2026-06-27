import type { CSSProperties } from 'react';

type EventNarrativeLineProps = {
  text: string;
  staggerIndex: number;
};

export default function EventNarrativeLine({
  text,
  staggerIndex,
}: EventNarrativeLineProps) {
  return (
    <p
      className="world-panel__event-line font-chronicle"
      style={{ '--stagger': staggerIndex } as CSSProperties}
    >
      <span className="world-panel__event-line-stroke" aria-hidden="true" />
      <span className="world-panel__event-line-text">{text}</span>
    </p>
  );
}
