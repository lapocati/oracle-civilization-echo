import {
  CAUSAL_CONTEXT_LIMIT,
  INITIAL_WORLD_SNAPSHOT_TEXT,
  WORLD_SNAPSHOT_SUMMARY_MAX,
  WORLD_SNAPSHOT_SUPPLEMENT_MAX,
  WORLD_SNAPSHOT_TEXT_MAX,
} from '@shared/engine/config.js';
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

【结构（必须遵守）】
输出两段，用空行（\\n\\n）分隔：
1. 历史概括段（≤${WORLD_SNAPSHOT_SUMMARY_MAX}字）：压缩【上一轮世界画像】全部要点——地理、生产、礼俗、制度与信仰；可换措辞但不可遗漏关键制度
2. 本轮新变段（≤${WORLD_SNAPSHOT_SUPPLEMENT_MAX}字）：以 1 句承接词（如「在此基础上」「与此同时」「随着…」）开头，整合本轮 causal_narrative 带来的新变化

【篇幅】
- 历史概括段 ≤${WORLD_SNAPSHOT_SUMMARY_MAX} 字
- 本轮新变段 ≤${WORLD_SNAPSHOT_SUPPLEMENT_MAX} 字
- 全文 ≤${WORLD_SNAPSHOT_TEXT_MAX} 字
- 禁止逐轮追加旧文；每轮须重写压缩历史段，新变段只写本轮增量
- 第三人称客观叙述当前聚落与世界面貌
- 禁止元叙事（不提见证者、玩家、系统）
- 禁止学术术语

输出 JSON：
{
  "text": "历史概括段\\n\\n本轮新变段"
}

当前第 ${input.roundNumber} 轮。`;
}
