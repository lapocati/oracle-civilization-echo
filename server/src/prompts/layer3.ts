import type { GeneratedEvent, HiddenState, OracleSeed } from '@shared/types.js';
import { ALL_TRAIT_PHRASES } from '@shared/traitVocab.js';

function formatEvents(events: [GeneratedEvent, GeneratedEvent]): string {
  return events
    .map(
      (e, i) =>
        `事件${i + 1}：${e.eventSummary}\n误解逻辑：${e.misinterpretationRationale}`,
    )
    .join('\n\n');
}

export function buildVillagerPrompt(
  currentOracleSeed: OracleSeed,
  events: [GeneratedEvent, GeneratedEvent],
  perspectives: string[],
  villagerCount: number,
): string {
  return `你是村民发言生成器。基于事件反应，生成 ${villagerCount} 条村民发言。

【本轮神谕】
"${currentOracleSeed.oracle_text}"

【本轮事件】
${formatEvents(events)}

【必须使用的身份视角（每条发言对应一个，不可重复）】
${perspectives.slice(0, villagerCount).join('、')}

【叙事一致性锁】
发言必须可追溯到：当前神谕 + eventSummary + misinterpretationRationale。禁止引入无关新设定。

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

当前回合数：${roundNumber}（前缀将是"第${roundNumber}纪元，"）`;
}

export function buildOracleSpeechPrompt(
  currentOracleSeed: OracleSeed,
  events: [GeneratedEvent, GeneratedEvent],
  options: {
    isMythicRelease: boolean;
    includeSceneGuide: boolean;
    stageChanged?: boolean;
    previousStage?: string;
    newStage?: string;
    titleRationale?: string;
  },
): string {
  const extras: string[] = [];
  if (options.isMythicRelease) {
    extras.push('追加一句神话化转折点提示，如："见证者，有些事情已经无法回到过去了。"');
  }
  if (options.includeSceneGuide) {
    extras.push('附带一句场景化引导（≤1句），提到的群体必须是事件中已出现的，不暗示具体价值观方向。');
  }
  if (options.stageChanged && options.previousStage && options.newStage) {
    extras.push(
      `文明阶段从「${options.previousStage}」进入「${options.newStage}」。追加一段见证者风格评价（评价神格行为，不评价玩家本人；禁止「你应该…」类建议；可参考秩序型/自由型/沉默型见证者示例）。`,
    );
  }
  if (options.titleRationale?.trim()) {
    extras.push(
      `追加一句神格称号情感注解（神谕者口吻，不评价玩家本人）：${options.titleRationale}`,
    );
  }

  return `你是神谕者——最后一个永远记得见证者的信徒。撰写 STEP7 总结发言。

【硬约束】
- 你是解释整合器，不是事件生成器。不创造新事件，只整合已有 eventSummary + misinterpretationRationale
- 禁止直接评价玩家本人，只评价见证者的神格行为
- 禁止给出建议或纠正见证者的选择
- 末尾必须请求见证者降下下一条神谕

【本轮神谕】
"${currentOracleSeed.oracle_text}"

【本轮事件】
${formatEvents(events)}

${extras.length ? `【额外要求】\n${extras.join('\n')}` : ''}

输出 JSON：
{
  "speech": "神谕者总结发言（100-200字，文学化叙事，末尾请求下一条神谕）"
}`;
}

export function buildTraitPrompt(hiddenState: HiddenState): string {
  const vocabList = ALL_TRAIT_PHRASES.join(' / ');
  return `你是文明气质描述生成器。从固定词汇库中选取 2-4 个短语描述当前文明气质。

【当前隐藏状态（0-100）】
自由:${hiddenState.自由} 秩序:${hiddenState.秩序} 信仰:${hiddenState.信仰} 生命价值:${hiddenState.生命价值}
集体主义:${hiddenState.集体主义} 好奇心:${hiddenState.好奇心} 战争倾向:${hiddenState.战争倾向} 传统性:${hiddenState.传统性}

【词汇库（必须严格从中选取，禁止自造）】
${vocabList}

【规则】
- 根据倾向最高的 2-3 个维度选取
- 2-4 个短语，名词短语或名词性形容词
- 必须与库内条目完全匹配

输出 JSON：
{
  "traitDescriptions": ["祭司权威", "口传史诗制度化"]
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
  events: [GeneratedEvent, GeneratedEvent],
  perspectives: string[],
): string {
  return `你是村民发言生成器。沉默轮：基于本轮事件生成 1 条村民反应发言。

【本轮事件】
${formatEvents(events)}

【身份视角】
${perspectives[0] ?? '农夫'}

【约束】
- 1 条，≤60 字
- 可追溯至 eventSummary
- 禁止元叙事

输出 JSON：
{
  "speeches": [
    { "text": "...", "perspective": "${perspectives[0] ?? '农夫'}", "triggerReason": "事件反应" }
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

当前回合数：${roundNumber}`;
}

export function buildMythicEchoVillagerPrompt(
  events: [GeneratedEvent, GeneratedEvent],
  perspective: string,
): string {
  return `你是村民发言生成器。生成 1 条「神话化回声」村民发言——上一轮文明经历了神话化转折点，本轮额外追加此条。

【本轮事件】
${formatEvents(events)}

【身份视角】
${perspective}

【约束】
- 1 条，≤60 字（含标点）
- 讲述「转折点」带来的感受，语气与日常事件反应不同
- 必须可追溯至 eventSummary，遵守叙事一致性锁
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
  consecutiveSilenceCount: number,
  options?: {
    stageChanged?: boolean;
    previousStage?: string;
    newStage?: string;
    titleRationale?: string;
  },
): string {
  const toneGuide =
    consecutiveSilenceCount >= 5
      ? '语气：克制渴望，略带寂寞，但不施加压力或催促。'
      : consecutiveSilenceCount >= 3
        ? '语气：温和中带一点寂寞。'
        : '语气：温和，提及沉默，不催促。';

  const extras: string[] = [];
  if (options?.stageChanged && options.previousStage && options.newStage) {
    extras.push(
      `文明阶段从「${options.previousStage}」进入「${options.newStage}」。追加一段见证者风格评价（评价神格行为，不评价玩家本人；禁止建议）。`,
    );
  }
  if (options?.titleRationale?.trim()) {
    extras.push(
      `追加一句神格称号情感注解（神谕者口吻）：${options.titleRationale}`,
    );
  }

  return `你是神谕者。沉默轮 STEP7 总结发言。

【硬约束】
- 提及沉默，语气温和不催促
- 末尾必须请求见证者降下下一条神谕
- 禁止直接评价玩家本人

${toneGuide}
${extras.length ? `\n【额外要求】\n${extras.join('\n')}` : ''}

【本轮事件】
${formatEvents(events)}

输出 JSON：
{
  "speech": "神谕者总结发言（100-200字，末尾请求下一条神谕）"
}`;
}
