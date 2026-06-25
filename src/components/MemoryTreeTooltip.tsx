import type { MemoryTreeDisplayRow } from '../game/memoryTree';
import './MemoryTreeTooltip.css';

interface MemoryTreeTooltipProps {
  rows: MemoryTreeDisplayRow[];
  visible: boolean;
}

function rowLabel(kind: MemoryTreeDisplayRow['kind']): string | null {
  if (kind === 'bridge') return '神谕者解释桥：';
  return null;
}

export default function MemoryTreeTooltip({
  rows,
  visible,
}: MemoryTreeTooltipProps) {
  if (!visible || rows.length === 0) return null;

  return (
    <div
      className="memory-tree-tooltip"
      role="tooltip"
      aria-hidden={!visible}
    >
      <ol className="memory-tree-tooltip__list">
        {rows.map((row, index) => {
          const isFirst = index === 0;
          const connectorClass =
            index === 0
              ? ''
              : index === 1
                ? 'memory-tree-tooltip__connector--active'
                : 'memory-tree-tooltip__connector--decline';

          return (
            <li
              key={`${row.kind}-${index}`}
              className={`memory-tree-tooltip__item memory-tree-tooltip__item--${row.kind}`}
            >
              {!isFirst && (
                <span
                  className={`memory-tree-tooltip__connector ${connectorClass}`}
                  aria-hidden="true"
                />
              )}
              {row.kind === 'event' ? (
                <p className="memory-tree-tooltip__event">{row.text}</p>
              ) : (
                <div
                  className={`memory-tree-tooltip__node${
                    row.isNewest ? ' memory-tree-tooltip__node--newest' : ''
                  }${row.kind === 'silence' ? ' memory-tree-tooltip__node--silence' : ''}`}
                >
                  {rowLabel(row.kind) && (
                    <span className="memory-tree-tooltip__label">
                      {rowLabel(row.kind)}
                    </span>
                  )}
                  <span className="memory-tree-tooltip__text">
                    {row.text}
                    {row.isNewest && (
                      <span className="memory-tree-tooltip__newest-tag">
                        （最新）
                      </span>
                    )}
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
