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
  const prevOverall = input.previousMaturity?.overall ?? 5;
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
- 相对上一轮单维变化通常 ≤5；首轮可从 5 附近起步
- 上一轮 overall=${prevOverall}；超过 50 后单轮 overall 总涨幅倾向 ≤4

【分阶段增量（按本轮事件 outcome 与 drift）】
- 萌芽：benign extension +2~+3；benign misread（low，无全局生产恶化）+1~+2；malign extension/misread 造成局部损害时单维 -1~0，overall 不涨
- 成长：benign extension +2~+4；low/mid misread +0~+2；含全局生产恶化的 misread 最多 -1
- 繁荣：extension +1~+3（须结合叙事实际后果）；mid misread +0~+1；high misread -1~-3
- 神话：extension +1~+2（须结合叙事实际后果）；high/mythic misread -2~-5

- 不要假定 extension 必涨分；malign 神谕被忠实执行且产生损害时，相关维度可下降
- 正向 misread：叙事无粮食崩溃/土地板结等全局生产恶化，可给小幅成长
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
