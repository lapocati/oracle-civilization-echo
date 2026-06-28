import type { GeneratedEvent, HiddenState } from '@shared/types.js';
import { VALUE_ANCHORS } from '@shared/engine/config.js';

export interface HiddenStateEvalInput {
  worldSnapshotText: string;
  events: GeneratedEvent[];
  previousHiddenState?: HiddenState;
  roundNumber: number;
}

function formatEvents(events: GeneratedEvent[]): string {
  return events
    .map(
      (e, i) =>
        `事件${i + 1}：${e.eventSummary} | outcome=${e.interpretation_outcome ?? 'misread'} | drift=${e.interpretation_drift}\n${e.causal_narrative}`,
    )
    .join('\n\n');
}

function formatPreviousState(state: HiddenState | undefined): string {
  if (!state) {
    return VALUE_ANCHORS.map((d) => `${d}:50`).join(' ');
  }
  return VALUE_ANCHORS.map((d) => `${d}:${state[d]}`).join(' ');
}

export function buildHiddenStateEvalPrompt(input: HiddenStateEvalInput): string {
  return `你是文明隐藏状态评估器。只读评估当前文明在八个价值维度上的倾向（0–100），不生成叙事。

【当前世界画像】
${input.worldSnapshotText}

【本轮事件】
${formatEvents(input.events)}

【上一轮评估（参考，可微调）】
${formatPreviousState(input.previousHiddenState)}

【八个维度】
自由、秩序、信仰、生命价值、集体主义、好奇心、战争倾向、传统性

【规则】
- 每个维度输出 0–100 整数
- 相对上一轮可有 ±15 以内合理波动
- 必须与世界画像和本轮因果叙述一致
- interpretation_outcome=extension 时，倾向与神谕 value_anchor 方向一致微调；若叙事为 malign 神谕的忠实执行且产生损害，按实际后果调整（如战争倾向↑、生命价值↓）
- 不要输出 drift_pressure

输出 JSON：
{
  "自由": 50,
  "秩序": 55,
  "信仰": 48,
  "生命价值": 52,
  "集体主义": 50,
  "好奇心": 45,
  "战争倾向": 40,
  "传统性": 58
}

当前第 ${input.roundNumber} 轮。`;
}
