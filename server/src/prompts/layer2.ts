import { CAUSAL_CONTEXT_LIMIT } from '@shared/engine/config.js';
import {
  buildMaturityDriftBlock,
  buildMaturityOutcomeBlock,
  buildPolarityOutcomeHint,
} from '@shared/engine/driftByMaturity.js';
import { resolveOraclePolarity } from '@shared/engine/oraclePolarity.js';
import type { CausalChainEntry, MaturityStage, OracleSeed } from '@shared/types.js';

export interface Layer2PromptInput {
  activeOracleWindow: OracleSeed[];
  oracleLibrary: OracleSeed[];
  causalChain: CausalChainEntry[];
  roundNumber: number;
  lastMythicRound: number | null;
  recentEventSummaries?: string[];
  recentCausalOpenings?: string[];
  maturityStage: MaturityStage;
}

export interface Layer2SilencePromptInput extends Layer2PromptInput {
  activeOracleWindow: OracleSeed[];
}

function formatOracleSeedLine(seed: OracleSeed, label: string): string {
  const weight = seed.weight ?? (seed.isInActiveSlot ? 1.0 : 0.5);
  const polarity = resolveOraclePolarity(seed);
  return `${label} id=${seed.id} | weight=${weight} | polarity=${polarity} | "${seed.oracle_text}" | category=${seed.category} | intensity=${seed.intensity} | scope=${seed.interpretation_scope} | op=${seed.cognitive_operation} | anchor=${seed.value_anchor}`;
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

function truncateChainText(text: string, maxLen = 30): string {
  const t = text.trim();
  return t.length <= maxLen ? t : `${t.slice(0, maxLen)}…`;
}

function formatCausalChain(chain: CausalChainEntry[]): string {
  const recent = chain.slice(-CAUSAL_CONTEXT_LIMIT);
  if (recent.length === 0) return '（尚无因果记录）';
  return recent
    .map((e, idx) => {
      const isLatest = idx === recent.length - 1;
      const body = isLatest ? e.chainText : truncateChainText(e.chainText);
      const outcomeTag = e.interpretation_outcome
        ? ` | outcome=${e.interpretation_outcome}`
        : '';
      return `第${e.createdAtRound}轮 | ids=${e.relatedOracleIds.join(',') || '—'}${outcomeTag} | ${body}`;
    })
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
      "causal_narrative": "≤150字，女祭司口吻：点明涉及哪些神谕、先前何事、如何长出此事；因果链清晰，禁止学术词",
      "misinterpretationRationale": "解读逻辑说明（20-60字）：extension 写为何落实合理；misread 写为何误解显得合理",
      "interpretation_outcome": "extension|misread",
      "interpretation_drift": "low|mid|high|mythic",
      "relatedOracleIds": ["槛位或神谕库中的真实 id"],
      "isMythicEvent": false
    }
  ]
}`;

const CAUSAL_RULES = `【causal_narrative 硬性要求】
- 你是女祭司，向见证者口述因果，不是复读神谕原文。
- 必须写出可追踪的推导链：点出 1–3 条相关神谕（优先用神谕主题词或 value_anchor 指代，如「礼让之风」「修墙之习」；「那句关于…的谕」每 3 轮最多 1 次，禁止连续使用）。
- 必须写出至少一个具体的实施动作或社会反应作为因果中间环节（谁如何理解/执行 → 社会反应 → 后果），禁止从神谕直接跳到后果。
- 每个转折要有逻辑支撑；允许文学化，但禁止空泛诗意。
- 禁止「由于」「导致」「基于」「认知失调」等学术因果词。
- 字数 ≤150（含标点）。

【interpretation_outcome 双轨】
- extension（延伸）：正确领会神谕本意并按其推进；interpretation_drift 必须为 low。
  - benign 极性：文明遵照神谕，产生积极演变；代价仅可来自落实过程本身（耗时、争执份额），禁止无关事故。
  - malign 极性：文明忠实执行负面指示，产生合乎逻辑的损害（牺牲、压制、损耗），不必立刻崩溃。
  - neutral 极性：社会按其价值观调整，结果中性或稍显约束。
- misread（误解）：理解偏差、执行变形；后果由变形后的行为决定；强度由 interpretation_drift 控制。

【单一主后果 / 禁止无关事故】
- 每条 causal_narrative 只写一条主因果链：神谕 → 一个主要实施或误解 → 一个主要后果；禁止堆叠第二个无关事故。
- 禁止为凑「代价」或「误解」编造与神谕主题无关的情节（如分享场景中的变质投毒、筑屋场景中的无故偷懒）。
- extension + benign：优先写「实施 → 效仿 → 礼俗初成」；不得用「不料」「竟」引入新损害。
- misread：消极后果必须紧接误解动作（曲解/听岔/断章取义）之后，且须能从误解方式推出（例：把「分享有余」听成「有余者全交公」→ 争执多占；禁止突然有人投变质食物）。
- 制度修补（记工簿、查验）仅可作为同一主链条的收尾，不得基于无关事故触发。

【extension 叙事规则】
- 神谕主题须被落实，用词可用：领会、效仿、添补、渐渐、自此、轮值、齐心、初成、奉行、落实、勒令、遵照、严行。
- benign：邻里效仿、礼俗初成、耕作/聚居/互助的小步进展。
- malign：勒令执行、献祭、驱逐、压制等忠实落实，须有具体动作与社会反应。
- 禁止无因果的灾难反转；禁止连番无理由恶化收成/土地。

【misread 叙事规则】
- 误解表述轮换：曲解、会错意、各自理解、断章取义、穿凿附会、听岔了、各执一词；禁止连续两轮使用「误以为」。
- 须写出曲解/听岔/断章取义等误解措辞，并给出中间实施环节。
- 后果须可控、可逆，尤其在萌芽/成长阶段（局部损耗可接受，禁止全球崩溃）。

【误解方向（极性 × 阶段）】
- 萌芽/成长 + benign：misread 可歪打正着（轮值、节庆、小习惯），drift 上限 low。
- 萌芽/成长 + malign：misread 表现为执行缩水、对象转移、畏惧拖延，部分削弱害处；禁止扭成全民受益。
- 萌芽/成长 + neutral：misread 写理解偏差与执行变形，后果中性或约束性。
- 繁荣/神话 + benign：misread 可有仪式僵化、派系纷争、解读过度。
- 繁荣/神话 + malign：misread/extension 可有派系狂热执行或过度执行，须有可感知代价。
- 繁荣/神话：misread 应占主导；drift 须匹配阶段下限；high/mythic 须写仪式化或神话凝结。

【句式多样化】
- 开场从以下范例池中轮换选用：长老们、坊间、祭典前、河畔、田埂上、集市中、夜议时、神谕传至村中、众人商议新旨。
- 禁止连续使用「新谕落下」「新谕被」等套话；可用「神谕传至」「长老宣读」「坊间议论」替代。
- 本轮开场前 4 字不得与【上轮已用开场】相同；地点式开场（村落里、晨光里等）勿连续两轮。
- 因果连接词可混用：继而、于是、渐渐、从此、转而、最终、分裂为、汇聚成。
- 「不料」「竟」仅可在 misread 且已写明误解原因后使用；extension 与 benign 神谕禁用。

【反螺旋硬规则（极性感知）】
- 若【近期因果链】已出现粮食短缺/土地板结/收成凋敝等全局灾难：
  - benign 神谕：优先 extension 写恢复尝试，勿无理由加深灾难。
  - malign 神谕：允许延续负面 misread/extension，但损害不得升级为全球崩溃，须局部可逆。
  - neutral 神谕：降低损害规模，给出合理因果中间环节。
- 禁止连续多轮 misread 且均为全局生产恶化（除非神谕极性为 malign 且损害已降为局部）。

【反重复硬规则】
- 禁止复制或改写上一轮 causal_narrative 的整段开头；仅用 ≤30 字概括上轮结局作起点。
- eventSummary 必须与【近期事件摘要】任一条字面不同，且描述本轮新增变化。
- 叙事结构：上轮结局（≤30字）→ 本轮新谕如何被接收 → 本轮新后果；不得只扩写旧段落。
- 若本轮神谕与上轮主题相近，须写深化落实或解读分歧，禁止同义复述，禁止为凑挫折编造无关事故。

【本轮新谕绑定（非沉默轮）】
- relatedOracleIds 必须包含【本轮新神谕】的 id。
- causal_narrative 必须有一段写清：本轮新谕如何被听见、施行或曲解（可与旧谕交互，但不可只写旧谕延续）。
- 若新谕涉及建设/科技/美德等主题，事件须体现该主题被如何落实或误读。

【interpretation_drift 四档（整体下调）】
- low：忠实落实，几乎无偏差（extension 默认档）
- mid：小幅断章取义，后果可控、可逆
- high：明显误读与仪式化，但须有因果出口
- mythic：误解凝结为神话/禁忌/创世叙事（须满足 mythic 间隔）

【事件数量】
- 默认只输出 1 个事件。
- 仅当槛位或库内神谕在本轮形成**明显对立/冲突**（如 amplify vs suppress 同一 anchor）时，可输出第 2 个事件，且两条事件视角不同、叙事相关。
- 无冲突时禁止输出 2 条。

【叙事一致性锁】
所有事件必须可追溯到：本轮/槛位/库内神谕 + 近期因果链。禁止无关新设定、新人物、新世界观。`;

const SILENCE_EXTRA = `【沉默轮补充】
- causal_narrative 须体现「无新谕」如何被解读（等待、考验、遗弃、启示已足够等）。
- relatedOracleIds 只引用槛位/库内真实 id；若无新谕，不要虚构 id。
- 萌芽/成长阶段：沉默可产出 extension（自发整理旧谕、互助补种、轮值守田、聚居互助），不限于误读。`;

function formatRecentOpenings(openings: string[] | undefined): string {
  if (!openings?.length) return '（无）';
  return openings.join('、');
}

function buildLayer2Body(
  input: Layer2PromptInput,
  extraBlocks: string,
): string {
  return `【当前轮次】第 ${input.roundNumber} 轮

【神谕槛位（容量4，最新在最后）】
${formatOracleSlots(input.activeOracleWindow)}

【神谕库（挤出槛位的历史神谕，含权重）】
${formatOracleLibrary(input.oracleLibrary)}

【最近 ${CAUSAL_CONTEXT_LIMIT} 条因果叙述】
${formatCausalChain(input.causalChain)}

【近期事件摘要】
${formatEventSummaries(input.recentEventSummaries)}

【上轮已用开场（本轮禁止复用）】
${formatRecentOpenings(input.recentCausalOpenings)}

${buildMaturityOutcomeBlock(input.maturityStage)}

${buildMaturityDriftBlock(input.maturityStage)}

${mythicConstraintBlock(input.roundNumber, input.lastMythicRound)}

${CAUSAL_RULES}

${extraBlocks}

【输出要求】
严格输出 JSON，不要额外文字：
${OUTPUT_SCHEMA}`;
}

export function buildLayer2Prompt(
  input: Layer2PromptInput,
  currentOracleSeed: OracleSeed,
): string {
  const polarity = resolveOraclePolarity(currentOracleSeed);
  const polarityHint = buildPolarityOutcomeHint(polarity, input.maturityStage);
  return `你是文明因果叙述者（女祭司口吻）。基于神谕槛位、神谕库与历史因果，生成本轮文明事件。

${buildLayer2Body(input, `【本轮新神谕】
${formatOracleSeedLine(currentOracleSeed, '新谕')}

【本轮神谕极性】${polarity}
（生成时须据此决定 extension/misread 的后果方向，禁止无视极性强行改善或强行灾难）
${polarityHint}`)}`;
}

export function buildLayer2SilencePrompt(input: Layer2SilencePromptInput): string {
  return `你是文明因果叙述者（女祭司口吻）。

【本轮特殊说明】
见证者本轮沉默，未降下新神谕。请从槛位、神谕库与既有因果链推导：沉默本身如何被解读、发酵。

${buildLayer2Body(input, SILENCE_EXTRA)}`;
}
