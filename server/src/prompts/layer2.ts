import { getDriftBand } from '@shared/engine/driftBands.js';
import type { HiddenState, OracleSeed } from '@shared/types.js';

function formatOracleWindow(window: OracleSeed[]): string {
  if (window.length === 0) return '（空）';
  return window
    .map(
      (s, i) =>
        `${i + 1}. id=${s.id} | "${s.oracle_text}" | category=${s.category} | intensity=${s.intensity} | scope=${s.interpretation_scope} | op=${s.cognitive_operation} | anchor=${s.value_anchor}`,
    )
    .join('\n');
}

function formatHiddenState(state: HiddenState): string {
  return Object.entries(state)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n');
}

function driftBandHint(pressure: number): string {
  const band = getDriftBand(pressure);
  if (band.label === 'mythic') {
    return `≥85：神话化释放区间，interpretation_drift 必须严格在 [${band.min}, ${band.max}]，且 isMythicRelease 必须为 true`;
  }
  return `interpretation_drift 必须严格在 [${band.min}, ${band.max}]（含边界）`;
}

export function buildLayer2Prompt(
  hiddenState: HiddenState,
  activeOracleWindow: OracleSeed[],
  currentOracleSeed: OracleSeed,
): string {
  const pressure = hiddenState.drift_pressure;
  const band = getDriftBand(pressure);
  const mythicBlock =
    band.label === 'mythic'
      ? `\n【神话化释放】\n当前 drift_pressure≥85，本轮必定触发神话化：isMythicRelease 必须为 true，interpretation_drift 必须在 [0.9, 1.0]。\n`
      : '';
  return `你是文明事件生成器。基于神谕历史和隐藏状态，生成本轮的 2 条文明事件及各自独立的记忆树。

【当前隐藏状态】
${formatHiddenState(hiddenState)}

【活跃神谕窗口（最近4条，最新在最后）】
${formatOracleWindow(activeOracleWindow)}

【本轮新神谕（OracleSeed）】
id=${currentOracleSeed.id}
"${currentOracleSeed.oracle_text}"
category=${currentOracleSeed.category} | intensity=${currentOracleSeed.intensity}
interpretation_scope=${currentOracleSeed.interpretation_scope}
cognitive_operation=${currentOracleSeed.cognitive_operation}
value_anchor=${currentOracleSeed.value_anchor}

【drift_pressure 区间提示】
当前 drift_pressure=${pressure}。${driftBandHint(pressure)}

【interpretation_drift 硬性约束】
你必须输出 interpretation_drift，代表本轮误解强度。
该值必须严格在 [${band.min}, ${band.max}] 之间（包含边界）。
请根据你构思的事件，选择最能反映其误解程度的具体数值。
${mythicBlock}
【叙事一致性锁】
所有事件必须可追溯到：当前 OracleSeed + 活跃窗口神谕历史。禁止引入无关的新设定、新人物、新世界观元素。

【输出要求】
严格输出 JSON，不要额外文字：

{
  "events": [
    {
      "eventSummary": "第一条事件摘要（系统认定已发生的事实，20-50字）",
      "misinterpretationRationale": "为何在神谕脉络下显得合理（20-60字）",
      "memoryTreeNodes": [
        { "seedId": "活跃窗口中某条神谕的id", "nodeText": "神谕文本或简短节点描述", "isExplanationBridge": false },
        { "seedId": "...", "nodeText": "...", "isExplanationBridge": false },
        { "seedId": "...", "nodeText": "...", "isExplanationBridge": false },
        { "seedId": "...", "nodeText": "...", "isExplanationBridge": false },
        { "seedId": "bridge", "nodeText": "【原神谕文本】逐渐被解读为【解读结果】", "isExplanationBridge": true }
      ],
      "isMythicEvent": false
    },
    {
      "eventSummary": "第二条事件（与第一条相关但视角/层面不同）",
      "misinterpretationRationale": "...",
      "memoryTreeNodes": [ "...同样5个节点，独立记忆树..." ],
      "isMythicEvent": false
    }
  ],
  "delta": { "维度名": "↑|↓|→", "...": "..." },
  "interpretation_drift": 0.0-1.0,
  "isMythicRelease": false
}

【记忆树规则】
- 每条事件恰好 5 个节点：4 个神谕节点（最新→最旧，seedId 必须来自活跃窗口真实 id）+ 1 个解释桥（isExplanationBridge=true）
- 解释桥格式："【原神谕】" + 被解读为/逐渐被理解为/最终变成了 + "【解读结果】"
- 禁止使用"由于""导致""基于"等学术因果词

【双事件规则】
- 2 条事件叙事相关但侧重点不同（如制度层面 vs 日常行为层面）
- 若 isMythicRelease=true，两条事件的 isMythicEvent 均为 true`;
}

export function buildLayer2SilencePrompt(
  hiddenState: HiddenState,
  activeOracleWindow: OracleSeed[],
): string {
  const pressure = hiddenState.drift_pressure;
  const band = getDriftBand(pressure);
  const mythicBlock =
    band.label === 'mythic'
      ? `\n【神话化释放】\n当前 drift_pressure≥85，本轮必定触发神话化：isMythicRelease 必须为 true，interpretation_drift 必须在 [0.9, 1.0]。\n`
      : '';

  return `你是文明事件生成器。

【本轮特殊说明】
见证者本轮选择了沉默，没有降下新的神谕。

请基于以下信息生成本轮事件：
- 当前文明状态：见下方 HiddenState
- 活跃神谕窗口（最近4条）：见下方
- 当前误解压力：${pressure}（本轮因沉默+5）

生成的事件应反映：
- 文明在没有新神谕输入的情况下，对已有神谕的持续消化/发酵
- 如果 drift_pressure 因此触发神话化释放，按正常神话化流程处理

【当前隐藏状态】
${formatHiddenState(hiddenState)}

【活跃神谕窗口（最近4条，最新在最后）】
${formatOracleWindow(activeOracleWindow)}

【drift_pressure 区间提示】
当前 drift_pressure=${pressure}。${driftBandHint(pressure)}

【interpretation_drift 硬性约束】
你必须输出 interpretation_drift，代表本轮误解强度。
该值必须严格在 [${band.min}, ${band.max}] 之间（包含边界）。
${mythicBlock}
【叙事一致性锁】
所有事件必须可追溯到活跃窗口神谕历史。禁止引入无关的新设定、新人物、新世界观元素。

【输出要求】
严格输出 JSON，不要额外文字。格式与正常轮一致：

{
  "events": [
    {
      "eventSummary": "第一条事件摘要（20-50字）",
      "misinterpretationRationale": "为何在神谕脉络下显得合理（20-60字）",
      "memoryTreeNodes": [
        { "seedId": "silence", "nodeText": "沉默", "isExplanationBridge": false, "isSilenceMarker": true },
        { "seedId": "活跃窗口神谕id", "nodeText": "...", "isExplanationBridge": false },
        { "seedId": "...", "nodeText": "...", "isExplanationBridge": false },
        { "seedId": "...", "nodeText": "...", "isExplanationBridge": false },
        { "seedId": "bridge", "nodeText": "沉默被他们解读为【解读结果】", "isExplanationBridge": true }
      ],
      "isMythicEvent": false
    },
    { "...第二条事件，独立记忆树..." }
  ],
  "delta": { "维度名": "↑|↓|→" },
  "interpretation_drift": 0.0-1.0,
  "isMythicRelease": false
}

【沉默轮记忆树规则】
- 每条事件恰好 5 个节点：1 个沉默标记（isSilenceMarker=true, seedId="silence"）+ 3 个活跃窗口神谕节点 + 1 个解释桥
- 解释桥须体现沉默如何被解读为事件原因
- 禁止使用"由于""导致""基于"等学术因果词`;
}
