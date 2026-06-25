/** @deprecated v8.0 — replaced by causal_narrative fallback in server validators */
import type { MemoryTreeNode, OracleSeed } from './types';

export function buildPlaceholderMemoryTree(
  activeWindow: OracleSeed[],
  eventSummary: string,
  isSilenceRound = false,
): MemoryTreeNode[] {
  const seeds = activeWindow.slice(-3);
  const nodes: MemoryTreeNode[] = [];

  if (isSilenceRound) {
    nodes.push({
      seedId: 'silence',
      nodeText: '沉默',
      isExplanationBridge: false,
      isSilenceMarker: true,
    });
  }

  for (const s of seeds) {
    nodes.push({
      seedId: s.id,
      nodeText: s.oracle_text,
      isExplanationBridge: false,
    });
  }

  while (nodes.filter((n) => !n.isExplanationBridge).length < 4) {
    nodes.splice(isSilenceRound ? 1 : 0, 0, {
      seedId: 'placeholder',
      nodeText: '（历史神谕）',
      isExplanationBridge: false,
    });
  }

  const oracleNodes = nodes.filter((n) => !n.isExplanationBridge).slice(-4);
  const bridge = {
    seedId: 'bridge',
    nodeText: isSilenceRound
      ? `沉默被他们解读为"${eventSummary.slice(0, 20)}"`
      : `"${seeds[seeds.length - 1]?.oracle_text ?? activeWindow[activeWindow.length - 1]?.oracle_text ?? '神谕'}"逐渐被解读为"${eventSummary.slice(0, 20)}"`,
    isExplanationBridge: true,
  };
  return [...oracleNodes, bridge];
}
