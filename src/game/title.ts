import type {
  CognitiveOperation,
  OracleCategory,
  OracleSeed,
  ValueAnchor,
} from '@shared/types';
import { DIVINE_TITLES, type DivineTitleName } from '@shared/engine';
import type { DivineTitle } from '@shared/types';
import { getDominantDimension } from './stage';
import type { HiddenState } from '@shared/types';

const TITLE_BY_DOMINANT: Record<ValueAnchor, DivineTitleName> = {
  自由: '自由之灵',
  秩序: '秩序之神',
  信仰: '怀疑之神',
  生命价值: '生命之母',
  集体主义: '静默者',
  好奇心: '真理探寻者',
  战争倾向: '战争之父',
  传统性: '时间编织者',
};

const CATEGORY_TITLE_HINTS: Partial<Record<OracleCategory, DivineTitleName>> = {
  生死观: '遗忘之神',
  苦难观: '苦难见证者',
  时间观: '时间编织者',
  真理观: '真理探寻者',
};

export function computeDivineTitle(
  hiddenState: HiddenState,
  recentSeeds: OracleSeed[],
  now = Date.now(),
): DivineTitle {
  const dominant = getDominantDimension(hiddenState);
  const last10 = recentSeeds.slice(-10);

  const scores = new Map<DivineTitleName, number>();

  for (const title of DIVINE_TITLES) {
    scores.set(title, 0);
  }

  if (dominant) {
    const dominantTitle = TITLE_BY_DOMINANT[dominant];
    scores.set(dominantTitle, (scores.get(dominantTitle) ?? 0) + 40);
  }

  const categoryCounts = new Map<OracleCategory, number>();
  for (const seed of last10) {
    categoryCounts.set(
      seed.category,
      (categoryCounts.get(seed.category) ?? 0) + 1,
    );
  }
  const topCategory = [...categoryCounts.entries()].sort(
    (a, b) => b[1] - a[1],
  )[0]?.[0];
  if (topCategory && CATEGORY_TITLE_HINTS[topCategory]) {
    const t = CATEGORY_TITLE_HINTS[topCategory]!;
    scores.set(t, (scores.get(t) ?? 0) + 35);
  }

  const avgIntensity =
    last10.length > 0
      ? last10.reduce((s, x) => s + x.intensity, 0) / last10.length
      : 0.5;
  const opCounts = countOperations(last10);

  if (avgIntensity > 0.7) {
    scores.set('秩序之神', (scores.get('秩序之神') ?? 0) + 12);
  }
  if ((opCounts.get('question') ?? 0) >= 2) {
    scores.set('怀疑之神', (scores.get('怀疑之神') ?? 0) + 25);
  }
  if ((opCounts.get('suppress') ?? 0) >= 2) {
    scores.set('静默者', (scores.get('静默者') ?? 0) + 15);
  }

  const winner = [...scores.entries()].sort((a, b) => b[1] - a[1])[0]![0];

  return {
    title: winner,
    awardedAt: now,
    rationale: buildTitleRationale(winner, dominant, avgIntensity),
  };
}

function countOperations(
  seeds: OracleSeed[],
): Map<CognitiveOperation, number> {
  const m = new Map<CognitiveOperation, number>();
  for (const s of seeds) {
    m.set(s.cognitive_operation, (m.get(s.cognitive_operation) ?? 0) + 1);
  }
  return m;
}

function buildTitleRationale(
  title: DivineTitleName,
  dominant: ValueAnchor | null,
  avgIntensity: number,
): string {
  if (dominant) {
    return `文明在「${dominant}」上的倾向与近期神谕风格，使他们称呼你为「${title}」。`;
  }
  if (avgIntensity > 0.7) {
    return `你的神谕一贯决绝，他们开始用「${title}」来称呼你。`;
  }
  return `他们尚未完全理解你，但「${title}」这个名字已经在低声流传。`;
}
