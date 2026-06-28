import type {
  InterpretationOutcome,
  OraclePolarity,
} from '../types.js';

/** 与建设/分享类 benign 神谕无自然因果的无关事故词 */
export const UNMOORED_INCIDENT_KEYWORDS = [
  '变质',
  '腹泻',
  '偷懒',
  '投毒',
  '霉变',
  '蓄意破坏',
  '故意破坏',
  '掺入污物',
  '混入污物',
  '怠工',
  '磨洋工',
] as const;

/** 损害性转折连接词 */
const SURPRISE_TURN_RE = /不料|竟/;

/** 通用损害词（extension 路径下无误解锚点则可疑） */
export const HARM_KEYWORDS = [
  ...UNMOORED_INCIDENT_KEYWORDS,
  '引发争执',
  '引发冲突',
  '多人病倒',
  '集体病倒',
] as const;

const MISREAD_ANCHOR_RE =
  /曲解|会错意|断章取义|穿凿附会|听岔|误以为|各执一词|断章|会错|理解成/;

const ANCHOR_LOOKBACK = 40;

export function hasMisreadAnchor(text: string, incidentIndex: number): boolean {
  const start = Math.max(0, incidentIndex - ANCHOR_LOOKBACK);
  const window = text.slice(start, incidentIndex);
  return MISREAD_ANCHOR_RE.test(window);
}

function findFirstIncidentIndex(text: string): number {
  let earliest = text.length;
  for (const kw of UNMOORED_INCIDENT_KEYWORDS) {
    const idx = text.indexOf(kw);
    if (idx >= 0 && idx < earliest) earliest = idx;
  }
  for (const kw of HARM_KEYWORDS) {
    if ((UNMOORED_INCIDENT_KEYWORDS as readonly string[]).includes(kw)) continue;
    const idx = text.indexOf(kw);
    if (idx >= 0 && idx < earliest) earliest = idx;
  }
  return earliest === text.length ? -1 : earliest;
}

export interface UnmooredComplicationInput {
  causalNarrative: string;
  interpretationOutcome: InterpretationOutcome;
  polarity: OraclePolarity;
}

/** 检测叙事中无锚点的无关事故；返回 retry 提示，否则 null */
export function detectUnmooredComplication(
  input: UnmooredComplicationInput,
): string | null {
  const narrative = input.causalNarrative.trim();
  if (!narrative) return null;

  const { interpretationOutcome: outcome, polarity } = input;

  // extension + benign: 禁止「不料/竟」引入损害
  if (outcome === 'extension' && polarity === 'benign' && SURPRISE_TURN_RE.test(narrative)) {
    const hasHarm = HARM_KEYWORDS.some((kw) => narrative.includes(kw));
    if (hasHarm || UNMOORED_INCIDENT_KEYWORDS.some((kw) => narrative.includes(kw))) {
      return (
        '【无关事故】extension + benign 神谕不得用「不料/竟」引入损害或无关事故。' +
        '请写实施→效仿→礼俗初成，移除变质/偷懒等无因果情节。'
      );
    }
  }

  // 无关事故关键词：前方须有误解锚点（misread 或任何 outcome）
  for (const kw of UNMOORED_INCIDENT_KEYWORDS) {
    const idx = narrative.indexOf(kw);
    if (idx < 0) continue;
    if (!hasMisreadAnchor(narrative, idx)) {
      return (
        `【无关事故】叙事含「${kw}」等与神谕主题无自然因果的情节，且前方无误解锚点。` +
        '请删除无关事故，或改为误解的直接后果（听岔份额、搞错对象等），并写明曲解/听岔措辞。'
      );
    }
  }

  // extension + 损害词但无误解锚点
  if (outcome === 'extension') {
    const incidentIdx = findFirstIncidentIndex(narrative);
    if (incidentIdx >= 0 && !hasMisreadAnchor(narrative, incidentIdx)) {
      const matched = [...UNMOORED_INCIDENT_KEYWORDS, ...HARM_KEYWORDS].find((kw) =>
        narrative.includes(kw),
      );
      if (matched) {
        return (
          `【无关事故】extension 叙事含「${matched}」等损害，但非神谕落实的自然结果。` +
          '请改为单一主后果链条，或改为 misread 并写明误解动作。'
        );
      }
    }
  }

  // misread: 「不料/竟」后损害但前方无误解锚点
  if (outcome === 'misread' && SURPRISE_TURN_RE.test(narrative)) {
    const surpriseMatch = narrative.match(SURPRISE_TURN_RE);
    if (surpriseMatch?.index != null) {
      const afterSurprise = narrative.slice(surpriseMatch.index);
      const hasHarmAfter = HARM_KEYWORDS.some((kw) => afterSurprise.includes(kw));
      if (
        hasHarmAfter &&
        !hasMisreadAnchor(narrative, surpriseMatch.index)
      ) {
        return (
          '【无关事故】misread 中「不料/竟」后的损害须紧接误解动作（曲解/听岔/断章取义）。' +
          '请先写明误解，再写其直接后果，禁止突然引入变质/偷懒等无关破坏。'
        );
      }
    }
  }

  return null;
}
