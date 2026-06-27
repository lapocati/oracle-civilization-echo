import { describe, expect, it } from 'vitest';
import { parseLayer2Output } from '../schemas.js';
import type { OracleSeed } from '@shared/types.js';

const baseSeed: OracleSeed = {
  id: 'seed-1',
  oracle_text: '休耕轮作以滋养土地',
  category: '幸福观',
  intensity: 0.4,
  semantic_origin: 'freeform',
  interpretation_scope: 'behavior',
  cognitive_operation: 'amplify',
  value_anchor: '生命价值',
  createdAt: 1,
};

const baseContext = {
  roundNumber: 3,
  lastMythicRound: null as number | null,
  maturityStage: '萌芽' as const,
  maturityOverall: 12,
  currentOracleSeed: baseSeed,
};

describe('parseLayer2Output outcome normalization', () => {
  it('keeps positive misread in 萌芽', () => {
    const result = parseLayer2Output(
      {
        events: [
          {
            eventSummary: '休耕被听岔，却促成轮值',
            causal_narrative:
              '田埂上，长老听岔了休耕轮作的谕，以为要集体休日祭祀。继而邻里轮值田间，竟渐渐稳住了收成。',
            misinterpretationRationale: '把轮作理解成祭祀休日，却歪打正着。',
            interpretation_outcome: 'misread',
            interpretation_drift: 'low',
            relatedOracleIds: ['seed-1'],
            isMythicEvent: false,
          },
        ],
      },
      baseContext,
    );
    expect(result.events[0]!.interpretation_outcome).toBe('misread');
    expect(result.events[0]!.interpretation_drift).toBe('low');
  });

  it('flips negative production misread to extension in 萌芽', () => {
    const result = parseLayer2Output(
      {
        events: [
          {
            eventSummary: '休耕被听岔，土地荒废',
            causal_narrative:
              '田埂上，长老听岔了休耕轮作的谕。继而土地渐瘠，收成反不如前。',
            misinterpretationRationale: '把轮作理解成轮流不耕作。',
            interpretation_outcome: 'misread',
            interpretation_drift: 'low',
            relatedOracleIds: ['seed-1'],
            isMythicEvent: false,
          },
        ],
      },
      baseContext,
    );
    expect(result.events[0]!.interpretation_outcome).toBe('extension');
    expect(result.events[0]!.interpretation_drift).toBe('low');
  });

  it('forces extension drift to low', () => {
    const result = parseLayer2Output(
      {
        events: [
          {
            eventSummary: '休耕轮作初成',
            causal_narrative:
              '晨光里，长老领会休耕轮作的谕，便安排田块轮流休养。继而邻里效仿，土地渐渐恢复肥力。',
            misinterpretationRationale: '轮作被正确延伸为田间制度。',
            interpretation_outcome: 'extension',
            interpretation_drift: 'mid',
            relatedOracleIds: ['seed-1'],
            isMythicEvent: false,
          },
        ],
      },
      { ...baseContext, maturityStage: '成长' },
    );
    expect(result.events[0]!.interpretation_outcome).toBe('extension');
    expect(result.events[0]!.interpretation_drift).toBe('low');
  });

  it('defaults missing outcome to misread and keeps positive narrative', () => {
    const result = parseLayer2Output(
      {
        events: [
          {
            eventSummary: '勤劳被曲解',
            causal_narrative: '他们听岔勤劳为本，却渐渐形成轮值协作之习。',
            misinterpretationRationale: '字面极端化却歪打正着。',
            interpretation_drift: 'low',
            relatedOracleIds: ['seed-1'],
            isMythicEvent: false,
          },
        ],
      },
      baseContext,
    );
    expect(result.events[0]!.interpretation_outcome).toBe('misread');
  });

  it('raises misread drift floor when maturityOverall exceeds 50', () => {
    const result = parseLayer2Output(
      {
        events: [
          {
            eventSummary: '派系因谕各执一词',
            causal_narrative:
              '祭典前，长老们曲解新谕，各派穿凿附会，仪式渐趋僵化，资源向一方倾斜。',
            misinterpretationRationale: '断章取义引发派系摩擦。',
            interpretation_outcome: 'misread',
            interpretation_drift: 'low',
            relatedOracleIds: ['seed-1'],
            isMythicEvent: false,
          },
        ],
      },
      { ...baseContext, maturityStage: '繁荣', maturityOverall: 62 },
    );
    expect(result.events[0]!.interpretation_outcome).toBe('misread');
    expect(result.events[0]!.interpretation_drift).toBe('mid');
  });
});
