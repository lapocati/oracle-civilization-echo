import { describe, expect, it } from 'vitest';
import {
  NarrativeValidationError,
  extractCausalOpening,
  validateLayer2PhraseVariety,
  validateOracleSpeech,
} from '../narrativeValidation.js';

describe('extractCausalOpening', () => {
  it('strips punctuation and takes first 6 Chinese chars', () => {
    expect(extractCausalOpening('晨光里，那句关于礼让')).toBe('晨光里那句关');
    expect(extractCausalOpening('  长老们将礼让写入村约')).toBe('长老们将礼让');
  });
});

describe('validateLayer2PhraseVariety', () => {
  it('rejects repeated opening prefix', () => {
    expect(() =>
      validateLayer2PhraseVariety('晨光里，众人商议新事。', [
        '晨光里，修墙已成惯例。',
      ]),
    ).toThrow(NarrativeValidationError);
  });

  it('rejects repeated template phrase', () => {
    expect(() =>
      validateLayer2PhraseVariety('村落里，那句关于礼让的谕被念出。', [
        '田埂上，那句关于修墙的谕被落实。',
      ]),
    ).toThrow(NarrativeValidationError);
  });

  it('rejects repeated location opening', () => {
    expect(() =>
      validateLayer2PhraseVariety('村落里，众人开始记史。', [
        '晨光里，众人开始议约。',
        '村落里，修墙已成惯例。',
      ]),
    ).toThrow(NarrativeValidationError);
  });

  it('accepts varied narrative', () => {
    expect(() =>
      validateLayer2PhraseVariety('长老们将新旨写入竹简，礼俗由此初成。', [
        '田埂上，众人按旧约轮值劳作。',
      ]),
    ).not.toThrow();
  });
});

describe('validateOracleSpeech', () => {
  it('rejects empty speech', () => {
    expect(() => validateOracleSpeech('   ')).toThrow(NarrativeValidationError);
  });

  it('rejects speech over 100 chars', () => {
    const long = '我'.repeat(101);
    expect(() => validateOracleSpeech(long)).toThrow(NarrativeValidationError);
  });

  it('rejects excessive metaphor chains', () => {
    const speech =
      '我见证，如种子般，如溪流般，如墙垣般，聚落渐渐稳固。';
    expect(() => validateOracleSpeech(speech)).toThrow(NarrativeValidationError);
  });

  it('accepts plain speech within limit', () => {
    const speech =
      '我见证他们按新旨轮值修墙，议事日确立，村约写进竹简，礼让与协作并行的秩序渐成。';
    expect(() => validateOracleSpeech(speech)).not.toThrow();
  });
});
