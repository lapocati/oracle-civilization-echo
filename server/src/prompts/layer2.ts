import { CAUSAL_CONTEXT_LIMIT } from '@shared/engine/config.js';
import type { CausalChainEntry, OracleSeed } from '@shared/types.js';

export interface Layer2PromptInput {
  activeOracleWindow: OracleSeed[];
  oracleLibrary: OracleSeed[];
  causalChain: CausalChainEntry[];
  roundNumber: number;
  lastMythicRound: number | null;
  recentEventSummaries?: string[];
}

export interface Layer2SilencePromptInput extends Layer2PromptInput {
  activeOracleWindow: OracleSeed[];
}

function formatOracleSeedLine(seed: OracleSeed, label: string): string {
  const weight = seed.weight ?? (seed.isInActiveSlot ? 1.0 : 0.5);
  return `${label} id=${seed.id} | weight=${weight} | "${seed.oracle_text}" | category=${seed.category} | intensity=${seed.intensity} | scope=${seed.interpretation_scope} | op=${seed.cognitive_operation} | anchor=${seed.value_anchor}`;
}

function formatOracleSlots(slots: OracleSeed[]): string {
  if (slots.length === 0) return '（空）';
  return slots
    .map((s, i) => formatOracleSeedLine(s, `槛位${i + 1}`))
    .join('\n');
}

function formatOracleLibrary(library: OracleSeed[]): string {
  if (library.length === 0) return '（空）';
  return library
    .map((s, i) => formatOracleSeedLine(s, `库${i + 1}`))
    .join('\n');
}

function formatCausalChain(chain: CausalChainEntry[]): string {
  const recent = chain.slice(-CAUSAL_CONTEXT_LIMIT);
  if (recent.length === 0) return '（尚无因果记录）';
  return recent
    .map(
      (e) =>
        `第${e.createdAtRound}轮 | ids=${e.relatedOracleIds.join(',') || '—'} | ${e.chainText}`,
    )
    .join('\n');
}

function formatEventSummaries(summaries: string[] | undefined): string {
  if (!summaries?.length) return '（无）';
  return summaries.map((s, i) => `${i + 1}. ${s}`).join('\n');
}

function mythicConstraintBlock(
  roundNumber: number,
  lastMythicRound: number | null,
): string {
  const gap =
    lastMythicRound == null ? '∞' : String(roundNumber - lastMythicRound);
  return `【mythic 间隔】
当前第 ${roundNumber} 轮；上次 mythic 轮次：${lastMythicRound ?? '从未'}；间隔 ${gap} 轮。
仅当间隔 ≥4 轮时，才可将 interpretation_drift 设为 mythic 且 isMythicEvent=true。
不满足时最高只能用 high，并写清误解如何被放大而非神话爆发。`;
}

const OUTPUT_SCHEMA = `{
  "events": [
    {
      "eventSummary": "≤30字，系统认定已发生的事实",
      "causal_narrative": "≤150字，女祭司口吻：点明涉及哪些神谕、先前何事、如何长出此事；用「他们先…继而…于是…」等自然因果，禁止学术词",
      "misinterpretationRationale": "为何在神谕脉络下显得合理（20-60字）",
      "interpretation_drift": "low|mid|high|mythic",
      "relatedOracleIds": ["槛位或神谕库中的真实 id"],
      "isMythicEvent": false
    }
  ]
}`;

const CAUSAL_RULES = `【causal_narrative 硬性要求】
- 你是女祭司，向见证者口述因果，不是复读神谕原文。
- 必须写出可追踪的推导链：点出 1–3 条相关神谕（可用「那句关于…的谕」指代，禁止连续堆砌整句神谕原文）。
- 每个转折要有逻辑支撑；允许文学化，但禁止空泛诗意。
- 禁止「由于」「导致」「基于」「认知失调」等学术因果词；改用「他们先…继而…于是…」「误以为…转而…」。
- 字数 ≤150（含标点）。

【interpretation_drift 四档】
- low：字面理解，偏差轻微
- mid：断章取义或过度引申
- high：强烈误读，引发明显冲突或仪式化行为
- mythic：误解凝结为神话/禁忌/创世叙事（须满足 mythic 间隔）

【事件数量】
- 默认只输出 1 个事件。
- 仅当槛位或库内神谕在本轮形成**明显对立/冲突**（如 amplify vs suppress 同一 anchor）时，可输出第 2 个事件，且两条事件视角不同、叙事相关。
- 无冲突时禁止输出 2 条。

【叙事一致性锁】
所有事件必须可追溯到：本轮/槛位/库内神谕 + 近期因果链。禁止无关新设定、新人物、新世界观。`;

export function buildLayer2Prompt(
  input: Layer2PromptInput,
  currentOracleSeed: OracleSeed,
): string {
  return `你是文明因果叙述者（女祭司口吻）。基于神谕槛位、神谕库与历史因果，生成本轮文明事件。

【当前轮次】第 ${input.roundNumber} 轮

【神谕槛位（容量4，最新在最后）】
${formatOracleSlots(input.activeOracleWindow)}

【神谕库（挤出槛位的历史神谕，含权重）】
${formatOracleLibrary(input.oracleLibrary)}

【本轮新神谕】
${formatOracleSeedLine(currentOracleSeed, '新谕')}

【最近 ${CAUSAL_CONTEXT_LIMIT} 条因果叙述】
${formatCausalChain(input.causalChain)}

【近期事件摘要】
${formatEventSummaries(input.recentEventSummaries)}

${mythicConstraintBlock(input.roundNumber, input.lastMythicRound)}

${CAUSAL_RULES}

【输出要求】
严格输出 JSON，不要额外文字：
${OUTPUT_SCHEMA}`;
}

export function buildLayer2SilencePrompt(input: Layer2SilencePromptInput): string {
  return `你是文明因果叙述者（女祭司口吻）。

【本轮特殊说明】
见证者本轮沉默，未降下新神谕。请从槛位、神谕库与既有因果链推导：沉默本身如何被误读、发酵。

【当前轮次】第 ${input.roundNumber} 轮

【神谕槛位（最近4条，最新在最后）】
${formatOracleSlots(input.activeOracleWindow)}

【神谕库】
${formatOracleLibrary(input.oracleLibrary)}

【最近 ${CAUSAL_CONTEXT_LIMIT} 条因果叙述】
${formatCausalChain(input.causalChain)}

【近期事件摘要】
${formatEventSummaries(input.recentEventSummaries)}

${mythicConstraintBlock(input.roundNumber, input.lastMythicRound)}

${CAUSAL_RULES}

【沉默轮补充】
- causal_narrative 须体现「无新谕」如何被解读（等待、考验、遗弃、启示已足够等）。
- relatedOracleIds 只引用槛位/库内真实 id；若无新谕，不要虚构 id。

【输出要求】
严格输出 JSON，不要额外文字：
${OUTPUT_SCHEMA}`;
}
