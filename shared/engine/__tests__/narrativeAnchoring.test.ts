import { describe, expect, it } from 'vitest';
import {
  detectUnmooredComplication,
  hasMisreadAnchor,
} from '../narrativeAnchoring.js';

describe('hasMisreadAnchor', () => {
  it('finds anchor before incident when misread stated', () => {
    const text =
      '田埂上，长老听岔了分享之谕，以为须全交公。不料有人争执多占份额。';
    const idx = text.indexOf('争执');
    expect(hasMisreadAnchor(text, idx)).toBe(true);
  });

  it('returns false when no misread anchor before incident', () => {
    const text =
      '长老们设立分食摊，渐渐连重症家属也来领取。不料有人将变质食物混入，引发数人腹泻。';
    const idx = text.indexOf('变质');
    expect(hasMisreadAnchor(text, idx)).toBe(false);
  });
});

describe('detectUnmooredComplication', () => {
  const sharingSpoilage =
    '牧场中病愈的牧童带回多余羊乳，长老们忆起分享有余之谕，于是召集村民设立分食摊。起初只分给轻症者，渐渐连重症家属也来领取。不料有人将变质食物混入，引发数人腹泻。长老会改派专人查验。';

  const buildingSlack =
    '分享有余之习渐成，新谕传至言互助筑屋。长老们会意召集青壮按户轮值帮工。先为病愈者修葺漏屋，继而全村效仿。不料有人偷懒，长老会改设记工簿。';

  const validMisread =
    '神谕传至村中，长老听岔了分享有余之谕，以为有余者须全交公柜。继而几户争执多占份额，长老只得改定轮值分食。';

  const validExtension =
    '神谕传至村中，众人领会互助筑屋之谕，便按户轮值帮工。继而全村效仿，每月一日共筑，礼俗由此初成。';

  it('rejects sharing narrative with spoiled food (user反例1)', () => {
    const hint = detectUnmooredComplication({
      causalNarrative: sharingSpoilage,
      interpretationOutcome: 'misread',
      polarity: 'benign',
    });
    expect(hint).toContain('无关事故');
  });

  it('rejects building narrative with slacking (user反例2)', () => {
    const hint = detectUnmooredComplication({
      causalNarrative: buildingSlack,
      interpretationOutcome: 'extension',
      polarity: 'benign',
    });
    expect(hint).toContain('无关事故');
  });

  it('accepts misread with direct consequence from misunderstanding', () => {
    expect(
      detectUnmooredComplication({
        causalNarrative: validMisread,
        interpretationOutcome: 'misread',
        polarity: 'benign',
      }),
    ).toBeNull();
  });

  it('accepts benign extension without spurious incidents', () => {
    expect(
      detectUnmooredComplication({
        causalNarrative: validExtension,
        interpretationOutcome: 'extension',
        polarity: 'benign',
      }),
    ).toBeNull();
  });

  it('rejects extension+benign with 不料 and harm', () => {
    const hint = detectUnmooredComplication({
      causalNarrative:
        '长老们领会新谕，便设立分食摊。不料有人将变质食物混入，引发腹泻。',
      interpretationOutcome: 'extension',
      polarity: 'benign',
    });
    expect(hint).toContain('不料');
  });
});
