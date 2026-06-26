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
  currentOracleSeed: baseSeed,
};

describe('parseLayer2Output outcome normalization', () => {
  it('flips misread to extension in 萌芽', () => {
    const result = parseLayer2Output(
      {
        events: [
          {
            eventSummary: '休耕被听岔，土地荒废',
            causal_narrative:
              '田埂上，长老听岔了休耕轮作的谕，以为要轮流荒废田地。继而众人各自歇息，土地无人照料。',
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

  it('defaults missing outcome to misread then may flip', () => {
    const result = parseLayer2Output(
      {
        events: [
          {
            eventSummary: '勤劳被曲解',
            causal_narrative: '他们听岔勤劳为本，以为要永不停歇。',
            misinterpretationRationale: '字面极端化。',
            interpretation_drift: 'low',
            relatedOracleIds: ['seed-1'],
            isMythicEvent: false,
          },
        ],
      },
      baseContext,
    );
    expect(result.events[0]!.interpretation_outcome).toBe('extension');
  });
});
