import { describe, expect, it } from 'vitest';
import { createInitialHiddenState } from '../hiddenState';
import { createInitialWorldMaturity } from '@shared/engine/maturity';
import {
  buildWorldStateSnapshot,
  isSevereMisread,
  pickMythicEchoPerspective,
  shouldIncludeSceneGuide,
} from '../cycleHelpers';
import type { GeneratedEvent } from '@shared/types';

function makeEvent(
  partial: Partial<GeneratedEvent>,
): GeneratedEvent {
  return {
    eventSummary: '测试',
    misinterpretationRationale: '测试',
    isMythicEvent: false,
    causal_narrative: '他们渐渐落实神谕。',
    interpretation_drift: 'low',
    interpretation_outcome: 'extension',
    relatedOracleIds: ['s1'],
    ...partial,
  };
}

describe('isSevereMisread', () => {
  it('returns false for extension events even with high drift', () => {
    expect(
      isSevereMisread([
        makeEvent({
          interpretation_outcome: 'extension',
          interpretation_drift: 'high',
        }),
      ]),
    ).toBe(false);
  });

  it('returns true only for misread with high or mythic drift', () => {
    expect(
      isSevereMisread([
        makeEvent({
          interpretation_outcome: 'misread',
          interpretation_drift: 'high',
        }),
      ]),
    ).toBe(true);
    expect(
      isSevereMisread([
        makeEvent({
          interpretation_outcome: 'misread',
          interpretation_drift: 'low',
        }),
      ]),
    ).toBe(false);
  });
});

describe('buildWorldStateSnapshot', () => {
  it('includes v8.0 world portrait, maturity, oracle library, and causal chain', () => {
    const snapshot = buildWorldStateSnapshot({
      hiddenState: createInitialHiddenState(),
      worldSnapshot: { id: 'ws-1', text: '荒原刚有人聚居', basedOnEventIds: [], round: 1 },
      worldMaturity: {
        overall: 30,
        dimensions: createInitialWorldMaturity().dimensions,
        stage: '成长',
        round: 2,
      },
      eventHistory: [],
      activeOracleWindow: [],
      oracleLibrary: [],
      fullOracleHistory: [],
      fullChronicle: [],
      causalChainEntries: [
        {
          id: 'cc-1',
          chainText: '因神谕关于死亡，祭司开始回避死者。',
          relatedOracleIds: ['s1'],
          relatedEventIds: ['e1'],
          createdAtRound: 1,
        },
      ],
    });

    expect(snapshot.worldSnapshot?.text).toBe('荒原刚有人聚居');
    expect(snapshot.worldMaturity?.overall).toBe(30);
    expect(snapshot.stage).toContain('成长');
    expect(snapshot.causalChainEntries).toHaveLength(1);
    expect(snapshot.tendencies).toHaveLength(8);
    expect(snapshot.currentTitle).toBeNull();
    expect(snapshot.traitDescriptions).toEqual([]);
  });
});

describe('shouldIncludeSceneGuide', () => {
  it('forces guide after mythic release', () => {
    expect(shouldIncludeSceneGuide(5, 0, true)).toBe(true);
  });

  it('triggers every 3 rounds when last was at 0', () => {
    expect(shouldIncludeSceneGuide(3, 0, false)).toBe(true);
    expect(shouldIncludeSceneGuide(2, 0, false)).toBe(false);
  });

  it('forces guide when gap reaches 6', () => {
    expect(shouldIncludeSceneGuide(10, 4, false)).toBe(true);
  });

  it('suppresses guide when gap is below 2', () => {
    expect(shouldIncludeSceneGuide(1, 0, false)).toBe(false);
  });
});

describe('pickMythicEchoPerspective', () => {
  it('prefers a perspective not used in the main batch', () => {
    const unlocked = ['农夫', '工匠', '商旅'];
    const used = ['农夫', '工匠'];
    const picked = pickMythicEchoPerspective(unlocked, used);
    expect(picked).toBe('商旅');
  });

  it('falls back to any unlocked perspective when all are used', () => {
    const unlocked = ['农夫', '工匠'];
    const picked = pickMythicEchoPerspective(unlocked, ['农夫', '工匠']);
    expect(unlocked).toContain(picked);
  });
});
