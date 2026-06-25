import { CAUSAL_CONTEXT_LIMIT, INITIAL_WORLD_SNAPSHOT_TEXT } from '@shared/engine/config.js';
import type { CausalChainEntry, GeneratedEvent, OracleSeed } from '@shared/types.js';

export interface WorldSnapshotPromptInput {
  previousSnapshotText: string | null;
  activeOracleWindow: OracleSeed[];
  events: GeneratedEvent[];
  causalChain: CausalChainEntry[];
  roundNumber: number;
}

function formatOracleSlots(slots: OracleSeed[]): string {
  if (slots.length === 0) return '（空）';
  return slots
    .map((s, i) => `槛位${i + 1}："${s.oracle_text}"`)
    .join('\n');
}

function formatEvents(events: GeneratedEvent[]): string {
  return events
    .map(
      (e, i) =>
        `事件${i + 1}：${e.eventSummary}\ncausal_narrative：${e.causal_narrative}`,
    )
    .join('\n\n');
}

function formatCausalChain(chain: CausalChainEntry[]): string {
  const recent = chain.slice(-CAUSAL_CONTEXT_LIMIT);
  if (recent.length === 0) return '（尚无因果记录）';
  return recent.map((e) => `第${e.createdAtRound}轮：${e.chainText}`).join('\n');
}

export function buildWorldSnapshotPrompt(input: WorldSnapshotPromptInput): string {
  const base =
    input.previousSnapshotText?.trim() || INITIAL_WORLD_SNAPSHOT_TEXT;

  return `你是世界画像撰写者。基于上一轮世界状态与本轮因果变化，写出更新后的世界画像。

【上一轮世界画像】
${base}

【当前神谕槛位】
${formatOracleSlots(input.activeOracleWindow)}

【本轮事件与因果叙述】
${formatEvents(input.events)}

【最近因果链（供连贯参考）】
${formatCausalChain(input.causalChain)}

【写作要求】
- 在上一轮画像基础上增量更新，不要全盘重写
- 整合本轮 causal_narrative 带来的社会/礼俗/信仰变化
- 第三人称客观叙述当前聚落与世界面貌，≤120字
- 禁止元叙事（不提见证者、玩家、系统）
- 禁止学术术语

输出 JSON：
{
  "text": "更新后的世界画像全文"
}

当前第 ${input.roundNumber} 轮。`;
}
