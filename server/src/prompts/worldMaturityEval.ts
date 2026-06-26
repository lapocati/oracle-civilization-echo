import type { GeneratedEvent, WorldMaturity } from '@shared/types.js';
import { MATURITY_STAGE_THRESHOLDS } from '@shared/engine/config.js';

export interface WorldMaturityEvalInput {
  worldSnapshotText: string;
  events: GeneratedEvent[];
  previousMaturity?: WorldMaturity;
  roundNumber: number;
}

const MATURITY_DIMS = [
  '政治秩序',
  '经济生产',
  '文化信仰',
  '社会凝聚',
  '对外探索',
] as const;

function formatEvents(events: GeneratedEvent[]): string {
  return events
    .map(
      (e, i) =>
        `事件${i + 1}：${e.eventSummary} | outcome=${e.interpretation_outcome ?? 'misread'} | drift=${e.interpretation_drift}\n${e.causal_narrative}`,
    )
    .join('\n\n');
}

function formatPreviousMaturity(m: WorldMaturity | undefined): string {
  if (!m) return 'overall:5 | 各维:5 | stage:萌芽';
  const dims = MATURITY_DIMS.map((d) => `${d}:${m.dimensions[d]}`).join(' ');
  return `overall:${m.overall} | ${dims} | stage:${m.stage}`;
}

export function buildWorldMaturityEvalPrompt(
  input: WorldMaturityEvalInput,
): string {
  return `你是世界成熟度评估器。评估文明五个维度的成长程度（0–100），并给出综合成熟度。

【阶段区间】
萌芽 0–${MATURITY_STAGE_THRESHOLDS.萌芽.max}
成长 ${MATURITY_STAGE_THRESHOLDS.成长.min}–${MATURITY_STAGE_THRESHOLDS.成长.max}
繁荣 ${MATURITY_STAGE_THRESHOLDS.繁荣.min}–${MATURITY_STAGE_THRESHOLDS.繁荣.max}
神话 ${MATURITY_STAGE_THRESHOLDS.神话.min}–100

【当前世界画像】
${input.worldSnapshotText}

【本轮事件】
${formatEvents(input.events)}

【上一轮成熟度（参考）】
${formatPreviousMaturity(input.previousMaturity)}

【五个维度】
政治秩序、经济生产、文化信仰、社会凝聚、对外探索

【规则】
- 每维 0–100 整数；overall 为五维加权平均（可四舍五入）
- 相对上一轮单维变化通常 ≤8；首轮可从 5 附近起步
- 建设型神谕 + low 误解时，经济生产、社会凝聚可较快上升（+2~+4 额外倾向）
- interpretation_outcome=extension 时，相关维度可较快上升（+3~+5）
- misread 在萌芽/成长阶段若叙事含生产恶化，不得大幅扣分，应视为可控波折
- 不要输出 stage（系统根据 overall 映射）

输出 JSON：
{
  "overall": 12,
  "dimensions": {
    "政治秩序": 10,
    "经济生产": 12,
    "文化信仰": 14,
    "社会凝聚": 11,
    "对外探索": 8
  }
}

当前第 ${input.roundNumber} 轮。`;
}
