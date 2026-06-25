import { useState } from 'react';
import type { MemoryTreeNode } from '@shared/types';
import { useGame } from '../context/GameContext';
import {
  buildMemoryTreeRows,
  canShowMemoryTree,
} from '../game/memoryTree';
import MemoryTreeTooltip from './MemoryTreeTooltip';
import bgVillage from '@assets/backgrounds/bg-village.png';
import './WorldPanel.css';

function hideBrokenImage(event: React.SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.dataset.hidden = 'true';
}

interface EventLineRowProps {
  summary: string;
  nodes: MemoryTreeNode[];
  isHovered: boolean;
  onEnter: () => void;
  onLeave: () => void;
}

function EventLineRow({
  summary,
  nodes,
  isHovered,
  onEnter,
  onLeave,
}: EventLineRowProps) {
  const interactive = canShowMemoryTree(nodes);
  const rows = buildMemoryTreeRows(summary, nodes);

  return (
    <div
      className={`world-panel__event-row${
        interactive ? ' world-panel__event-row--interactive' : ''
      }`}
      onMouseEnter={interactive ? onEnter : undefined}
      onMouseLeave={interactive ? onLeave : undefined}
    >
      <p className="world-panel__event-line">{summary}</p>
      {rows && (
        <MemoryTreeTooltip rows={rows} visible={isHovered} />
      )}
    </div>
  );
}

export default function WorldPanel() {
  const { currentEvents, cyclePhase, eventsReady } = useGame();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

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
          {currentEvents.map((event, index) => (
            <EventLineRow
              key={event.id}
              summary={event.summary}
              nodes={event.memoryTreeNodes}
              isHovered={hoveredIndex === index}
              onEnter={() => setHoveredIndex(index)}
              onLeave={() =>
                setHoveredIndex((prev) => (prev === index ? null : prev))
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}
