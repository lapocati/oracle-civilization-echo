import { describe, expect, it } from 'vitest';
import type { MemoryTreeNode } from '@shared/types';
import { buildMemoryTreeRows, canShowMemoryTree } from '../memoryTree';

function normalNodes(): MemoryTreeNode[] {
  return [
    { seedId: 'd', nodeText: '法律高于人情', isExplanationBridge: false },
    { seedId: 'c', nodeText: '统一比自由重要', isExplanationBridge: false },
    { seedId: 'b', nodeText: '知识属于所有人', isExplanationBridge: false },
    { seedId: 'a', nodeText: '真理应被质疑', isExplanationBridge: false },
    {
      seedId: 'bridge',
      nodeText: '「真理应被质疑」逐渐被解读为「神圣不可言说」',
      isExplanationBridge: true,
    },
  ];
}

function silenceNodes(): MemoryTreeNode[] {
  return [
    { seedId: 'c', nodeText: '统一比自由重要', isExplanationBridge: false },
    { seedId: 'b', nodeText: '知识属于所有人', isExplanationBridge: false },
    { seedId: 'a', nodeText: '真理应被质疑', isExplanationBridge: false },
    {
      seedId: 'silence',
      nodeText: '沉默',
      isExplanationBridge: false,
      isSilenceMarker: true,
    },
    {
      seedId: 'bridge',
      nodeText: '沉默被他们解读为「旧谕被重新诵读」',
      isExplanationBridge: true,
    },
  ];
}

describe('memoryTree', () => {
  it('returns null for invalid node counts', () => {
    expect(buildMemoryTreeRows('事件', [])).toBeNull();
    expect(canShowMemoryTree([])).toBe(false);
  });

  it('orders normal round oldest to newest with bridge after event', () => {
    const rows = buildMemoryTreeRows('祭司阶层开始沉默', normalNodes());
    expect(rows).not.toBeNull();
    expect(rows!.map((r) => r.kind)).toEqual([
      'event',
      'bridge',
      'oracle',
      'oracle',
      'oracle',
      'oracle',
    ]);
    expect(rows![0]!.text).toBe('祭司阶层开始沉默');
    expect(rows![1]!.text).toContain('逐渐被解读为');
    expect(rows![2]!.text).toBe('真理应被质疑');
    expect(rows![5]!.text).toBe('法律高于人情');
    expect(rows![5]!.isNewest).toBe(true);
    expect(rows![2]!.isNewest).toBeFalsy();
  });

  it('handles silence marker nodes', () => {
    const rows = buildMemoryTreeRows('天空沉寂', silenceNodes());
    expect(rows).not.toBeNull();
    expect(rows!.some((r) => r.kind === 'silence' && r.text === '沉默')).toBe(
      true,
    );
    const newest = rows!.filter((r) => r.isNewest);
    expect(newest).toHaveLength(1);
    expect(newest[0]!.kind).toBe('oracle');
  });
});
