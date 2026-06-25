import type { MemoryTreeNode } from '@shared/types';

export interface MemoryTreeDisplayRow {
  kind: 'event' | 'bridge' | 'oracle' | 'silence';
  text: string;
  isNewest?: boolean;
}

const EXPECTED_NODE_COUNT = 5;

export function canShowMemoryTree(nodes: MemoryTreeNode[]): boolean {
  return nodes.length === EXPECTED_NODE_COUNT;
}

export function buildMemoryTreeRows(
  eventSummary: string,
  nodes: MemoryTreeNode[],
): MemoryTreeDisplayRow[] | null {
  if (!canShowMemoryTree(nodes)) return null;

  const bridge = nodes.find((n) => n.isExplanationBridge);
  if (!bridge) return null;

  const oracles = nodes.filter((n) => !n.isExplanationBridge);
  if (oracles.length !== 4) return null;

  const rows: MemoryTreeDisplayRow[] = [
    { kind: 'event', text: eventSummary },
    { kind: 'bridge', text: bridge.nodeText },
  ];

  const oldestToNewest = [...oracles].reverse();
  const newestNonSilenceIdx = oldestToNewest.reduce(
    (idx, node, i) => (!node.isSilenceMarker ? i : idx),
    -1,
  );

  for (let i = 0; i < oldestToNewest.length; i++) {
    const node = oldestToNewest[i]!;
    rows.push({
      kind: node.isSilenceMarker ? 'silence' : 'oracle',
      text: node.nodeText,
      isNewest: i === newestNonSilenceIdx,
    });
  }

  return rows;
}
