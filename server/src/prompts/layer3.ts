import type { GeneratedEvent, MaturityStage, OracleSeed } from '@shared/types.js';
import { FIXED_PERSPECTIVES } from '@shared/engine/config.js';
import { chroniclePrefix } from '@shared/engine/chronicle.js';

export { FIXED_PERSPECTIVES };

const PERSPECTIVE_VOICE_GUIDE: Record<string, string> = {
  农夫: '关注土地、收成、季节、牲畜与日常劳作；语气朴实、具体、贴近地面。',
  工匠: '关注器物、建造、手艺与材料；语气务实、讲究细节与工艺。',
  祭司: '关注仪式、征兆、神意解读与禁忌；语气庄重、带隐喻。',
  商旅: '关注路途、交易、外乡见闻与流动信息；语气开阔、比较式。',
  长者: '关注记忆、传统、聚落秩序与过往教训；语气沉稳、常引旧日。',
};

function formatPerspectiveVoiceGuide(perspectives: string[]): string {
  const lines = perspectives.map((p) => {
    const guide = PERSPECTIVE_VOICE_GUIDE[p];
    return guide ? `- ${p}：${guide}` : `- ${p}`;
  });
  return `【身份语气指引（每条发言须体现对应身份，但禁止直呼身份）】\n${lines.join('\n')}`;
}

function formatEvents(events: [GeneratedEvent, GeneratedEvent]): string {
  const unique =
    events[0]!.eventSummary === events[1]!.eventSummary ? [events[0]!] : events;
  return unique
    .map(
      (e, i) =>
        `事件${i + 1}：${e.eventSummary} | outcome=${e.interpretation_outcome ?? 'misread'}\ncausal_narrative：${e.causal_narrative}\n解读逻辑：${e.misinterpretationRationale}`,
    )
    .join('\n\n');
}

export function buildVillagerPrompt(
  worldSnapshotText: string,
  events: [GeneratedEvent, GeneratedEvent],
  perspectives: string[],
  villagerCount: number,
): string {
  return `你是村民发言生成器。基于世界画像与本轮事件，生成 ${villagerCount} 条村民发言。

【当前世界画像】
${worldSnapshotText}

【本轮事件】
${formatEvents(events)}

【必须使用的身份视角（每条发言对应一个，不可重复）】
${perspectives.slice(0, villagerCount).join('、')}

${formatPerspectiveVoiceGuide(perspectives.slice(0, villagerCount))}

【叙事一致性锁】
发言必须可追溯到：世界画像 + eventSummary + causal_narrative。禁止引入无关新设定。

【约束】
- 每条 ≤60 字（含标点）
- 禁止身份自称（如"作为农夫"）
- 只描述所见所感，不做全局判断
- 不同视角语气、关注点必须有明显差异

输出 JSON：
{
  "speeches": [
    { "text": "...", "perspective": "农夫", "triggerReason": "事件反应" }
  ]
}`;
}

export function buildChroniclePrompt(
  events: [GeneratedEvent, GeneratedEvent],
  roundNumber: number,
): string {
  return `你是编年史撰写者。为本轮最核心的变化写一句编年史后缀。

【本轮事件】
${formatEvents(events)}

【格式要求】
- 只输出后缀部分（不含"第x纪元，"前缀，系统会自动添加）
- 后缀 + 前缀总字数 ≤30 字（中文含标点）
- 必须可追溯至 eventSummary
- 遵守叙事一致性锁

输出 JSON：
{
  "suffix": "律法刻上石柱，质疑声渐熄。",
  "relatedEventIndex": 0
}

当前回合数：${roundNumber}（前缀将是"${chroniclePrefix(roundNumber)}"）`;
}

export interface OracleSpeechOptions {
  isMythicRelease: boolean;
  includeSceneGuide: boolean;
  maturityStageChanged?: boolean;
  previousMaturityStage?: MaturityStage;
  newMaturityStage?: MaturityStage;
  currentMaturityStage?: MaturityStage;
  severeMisread?: boolean;
  /** @deprecated v8.0 — use maturityStageChanged */
  stageChanged?: boolean;
  /** @deprecated v8.0 */
  previousStage?: string;
  /** @deprecated v8.0 */
  newStage?: string;
}

function buildOracleSpeechClosingRules(options: OracleSpeechOptions): string {
  const lines = [
    '- 你是因果解释整合器，不是事件生成器。整合 causal_narrative + 世界画像，不创造新事件',
    '- 禁止直接评价玩家本人，只评价见证者的神格行为',
    '- 禁止给出建议或纠正见证者的选择',
    '- 默认以观察/见证收束，末尾不要求降下神谕',
  ];
  if (options.severeMisread) {
    lines.push(
      '- 本轮误解严重（high/mythic）：末尾追加 1 句，温和请求见证者降下下一条神谕（勿用固定套话）',
    );
  }
  const stage =
    options.currentMaturityStage ??
    options.newMaturityStage ??
    options.previousMaturityStage;
  if (stage === '萌芽' && !options.severeMisread) {
    lines.push(
      '- 聚落尚幼：可追加 1 句软性建设引导（如耕作、聚居、互助），不算催谕',
    );
  }
  return lines.join('\n');
}

const ORACLE_LANGUAGE_STYLE = `【语言风格】
- ≤100字（含标点，硬上限）；所有追加要求须计入总量
- 用完整陈述句叙述因果，一次说清一件事
- 禁止连续 3 个以上短比喻句（如「如…般」「化作…」「凝为…」连用）
- 禁止堆砌抽象意象（种子、沃土、墨迹、契约初痕等）超过 1 处
- 优先用具体事实（谁在做什么、形成了什么规矩）而非诗化概括
- 保持「我见证…」的第一人称信徒口吻，但语气平实、好懂`;

export function buildOracleSpeechPrompt(
  currentOracleSeed: OracleSeed,
  events: [GeneratedEvent, GeneratedEvent],
  worldSnapshotText: string,
  options: OracleSpeechOptions,
): string {
  const extras: string[] = [];
  if (options.isMythicRelease) {
    extras.push(
      '追加一句神话化转折点提示，如："见证者，有些事情已经无法回到过去了。"',
    );
  }
  if (options.includeSceneGuide) {
    extras.push(
      '附带一句场景化引导（≤1句），提到的群体必须是事件中已出现的，不暗示具体价值观方向。',
    );
  }
  const stageChanged =
    options.maturityStageChanged ??
    (options.stageChanged &&
      Boolean(options.previousStage) &&
      Boolean(options.newStage));
  const prevStage = options.previousMaturityStage ?? options.previousStage;
  const nextStage = options.newMaturityStage ?? options.newStage;
  if (stageChanged && prevStage && nextStage) {
    extras.push(
      `世界成熟度阶段从「${prevStage}」进入「${nextStage}」。追加一段见证者风格评价（须计入100字总量；评价神格行为，不评价玩家本人；禁止「你应该…」类建议）。`,
    );
  }

  return `你是神谕者——最后一个永远记得见证者的信徒。撰写本轮总结发言。

【硬约束】
${buildOracleSpeechClosingRules(options)}

${ORACLE_LANGUAGE_STYLE}

【当前世界画像】
${worldSnapshotText}

【本轮神谕】
"${currentOracleSeed.oracle_text}"

【本轮事件】
${formatEvents(events)}

${extras.length ? `【额外要求】\n${extras.join('\n')}\n- 以上追加内容须计入100字总量` : ''}

输出 JSON：
{
  "speech": "神谕者总结发言（≤100字）"
}`;
}

export function buildSilenceStatusVillagerPrompt(
  perspectives: string[],
  consecutiveSilenceCount: number,
): string {
  const count = Math.min(2, perspectives.length);
  const toneHint =
    consecutiveSilenceCount >= 3
      ? '语气可略带「神已离去」「我们被遗忘」的叙事感，但不绝望。'
      : '反映天空安静、无新谕的现状。';

  return `你是村民发言生成器。见证者本轮尚未降下神谕（沉默轮 STEP1 状态发言）。

【任务】
生成 ${count} 条村民发言，反映「没有新神谕」的现状。
${toneHint}

【必须使用的身份视角（不可重复）】
${perspectives.slice(0, count).join('、')}

${formatPerspectiveVoiceGuide(perspectives.slice(0, count))}

【约束】
- 每条 ≤60 字（含标点）
- 只描述所见所感
- 不同视角语气、关注点必须有明显差异
- 禁止元叙事（不提「见证者」「玩家」）

输出 JSON：
{
  "speeches": [
    { "text": "...", "perspective": "农夫", "triggerReason": "沉默状态" }
  ]
}`;
}

export function buildSilenceEventVillagerPrompt(
  worldSnapshotText: string,
  events: [GeneratedEvent, GeneratedEvent],
  perspectives: string[],
  villagerCount: number,
): string {
  const count = Math.min(villagerCount, perspectives.length);
  return `你是村民发言生成器。沉默轮：基于世界画像与本轮事件生成 ${count} 条村民反应发言。

【当前世界画像】
${worldSnapshotText}

【本轮事件】
${formatEvents(events)}

【必须使用的身份视角（不可重复）】
${perspectives.slice(0, count).join('、')}

${formatPerspectiveVoiceGuide(perspectives.slice(0, count))}

【约束】
- 每条 ≤60 字
- 可追溯至 causal_narrative
- 禁止元叙事

输出 JSON：
{
  "speeches": [
    { "text": "...", "perspective": "农夫", "triggerReason": "事件反应" }
  ]
}`;
}

export function buildSilenceChroniclePrompt(
  events: [GeneratedEvent, GeneratedEvent],
  roundNumber: number,
): string {
  return `你是编年史撰写者。沉默轮：记录「沉默之年纪」类型条目。

【本轮事件】
${formatEvents(events)}

【格式要求】
- 只输出后缀（不含"第x纪元，"前缀）
- 后缀 + 前缀总字数 ≤30 字
- 内容反映沉默/旧谕重读，禁止元叙事（不提见证者、玩家、未降神谕等直白表述）

✅ 示例后缀：天空沉寂，旧谕被重新解读。
❌ 反例：见证者没有降下神谕，文明陷入迷茫。

输出 JSON：
{
  "suffix": "天空沉寂，旧谕被重新解读。",
  "relatedEventIndex": 0
}

当前回合数：${roundNumber}（前缀将是"${chroniclePrefix(roundNumber)}"）`;
}

export function buildMythicEchoVillagerPrompt(
  worldSnapshotText: string,
  events: [GeneratedEvent, GeneratedEvent],
  perspective: string,
): string {
  return `你是村民发言生成器。生成 1 条「神话化回声」村民发言——上一轮文明经历了神话化转折点，本轮额外追加此条。

【当前世界画像】
${worldSnapshotText}

【本轮事件】
${formatEvents(events)}

【身份视角】
${perspective}

${formatPerspectiveVoiceGuide([perspective])}

【约束】
- 1 条，≤60 字（含标点）
- 讲述「转折点」带来的感受，语气与日常事件反应不同
- 必须可追溯至 causal_narrative，遵守叙事一致性锁
- 禁止身份自称，禁止元叙事

输出 JSON：
{
  "speeches": [
    { "text": "...", "perspective": "${perspective}", "triggerReason": "神话化回声" }
  ]
}`;
}

export function buildSilenceOracleSpeechPrompt(
  events: [GeneratedEvent, GeneratedEvent],
  worldSnapshotText: string,
  consecutiveSilenceCount: number,
  options?: OracleSpeechOptions,
): string {
  const toneGuide =
    consecutiveSilenceCount >= 5
      ? '语气：克制渴望，略带寂寞，但不施加压力或催促。'
      : consecutiveSilenceCount >= 3
        ? '语气：温和中带一点寂寞。'
        : '语气：温和，提及沉默，不催促。';

  const extras: string[] = [];
  const stageChanged =
    options?.maturityStageChanged ??
    (options?.stageChanged &&
      Boolean(options?.previousStage) &&
      Boolean(options?.newStage));
  const prevStage = options?.previousMaturityStage ?? options?.previousStage;
  const nextStage = options?.newMaturityStage ?? options?.newStage;
  if (stageChanged && prevStage && nextStage) {
    extras.push(
      `世界成熟度阶段从「${prevStage}」进入「${nextStage}」。追加一段见证者风格评价（须计入100字总量；评价神格行为，不评价玩家本人；禁止建议）。`,
    );
  }

  const closingRules = options
    ? buildOracleSpeechClosingRules(options)
    : '- 提及沉默，语气温和不催促\n- 默认以观察收束，不要求降下神谕';

  return `你是神谕者。沉默轮总结发言。

【硬约束】
${closingRules}
- 禁止直接评价玩家本人

${ORACLE_LANGUAGE_STYLE}

${toneGuide}
${extras.length ? `\n【额外要求】\n${extras.join('\n')}\n- 以上追加内容须计入100字总量` : ''}

【当前世界画像】
${worldSnapshotText}

【本轮事件】
${formatEvents(events)}

输出 JSON：
{
  "speech": "神谕者总结发言（≤100字）"
}`;
}
