import { describe, expect, it } from 'vitest';
import type { GeneratedEvent } from '@shared/types.js';
import {
  NarrativeValidationError,
  validateLayer2CausalNarratives,
  validateOutcomeConsistency,
  buildLayer2CausalContext,
} from '../narrativeValidation.js';

function makeEvent(
  partial: Partial<GeneratedEvent> & Pick<GeneratedEvent, 'causal_narrative'>,
): GeneratedEvent {
  return {
    eventSummary: '测试事件',
    misinterpretationRationale: '测试逻辑',
    isMythicEvent: false,
    interpretation_drift: 'low',
    interpretation_outcome: 'extension',
    relatedOracleIds: ['seed-1'],
    ...partial,
  };
}

describe('validateOutcomeConsistency', () => {
  it('rejects extension with non-low drift', () => {
    expect(() =>
      validateOutcomeConsistency(
        makeEvent({
          interpretation_outcome: 'extension',
          interpretation_drift: 'mid',
          causal_narrative: '他们领会神谕，渐渐落实。',
        }),
      ),
    ).toThrow(NarrativeValidationError);
  });

  it('accepts extension with low drift', () => {
    expect(() =>
      validateOutcomeConsistency(
        makeEvent({
          causal_narrative: '他们领会神谕，渐渐落实耕作。',
        }),
      ),
    ).not.toThrow();
  });
});

describe('validateLayer2CausalNarratives extension path', () => {
  const context = buildLayer2CausalContext(
    [
      {
        id: 'seed-1',
        oracle_text: '休耕轮作',
        category: '幸福观',
        intensity: 0.4,
        semantic_origin: 'freeform',
        interpretation_scope: 'behavior',
        cognitive_operation: 'amplify',
        value_anchor: '生命价值',
        createdAt: 1,
      },
    ],
    [],
  );

  it('accepts extension narrative with positive connectors', () => {
    const events = [
      makeEvent({
        causal_narrative:
          '田埂上，长老领会那句关于休耕的新谕，便安排东亩与西亩轮流休养。继而邻里效仿添补田埂，青年轮值田间，土地渐渐恢复肥力。从此村落里多了轮流守田的规矩，一季下来收成企稳，众人也更愿齐心劳作。',
      }),
    ];
    expect(() => validateLayer2CausalNarratives(events, context)).not.toThrow();
  });

  it('accepts malign extension narrative with execution connectors', () => {
    const events = [
      makeEvent({
        causal_narrative:
          '祭典前，长老奉行新降之谕，勒令每户在议事柱前献出第一捧谷物作象征献祭。继而青年遵照严行，几户人家短期缺粮，坊间议论愈烈，众人畏惧更深层的执行，村落气氛一时压抑。',
      }),
    ];
    expect(() => validateLayer2CausalNarratives(events, context)).not.toThrow();
  });
});
