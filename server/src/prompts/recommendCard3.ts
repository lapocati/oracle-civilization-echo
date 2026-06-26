export function buildRecommendCard3Prompt(
  worldSnapshotText: string,
  latestCausalNarrative: string,
): string {
  return `你是一个神谕推荐系统。基于以下信息，为见证者推荐一条"回应现状、推动建设"的新神谕：

【当前世界画像】
${worldSnapshotText || '（暂无）'}

【最新因果叙述】
${latestCausalNarrative}

【说明】
为玩家生成一条对当下世界状况做出回应的建设型神谕。
- 缺粮→水利/储粮；分裂→互助/公平；无文字→记史/传授
- 禁止抽象哲学、战争煽动、虚无主义

输出格式：
{
  "recommended_oracle": "新神谕文本（一句话，≤10个汉字，无逗号，表达必须直白、无歧义）",
  "responds_to": "回应的是世界画像或因果中的哪个状况",
  "stance": "reinforce | counterbalance",
  "rationale": "为什么推荐这条（内部用，不展示给玩家）",
  "category": "生死观 | 秩序观 | 真理观 | 幸福观 | 权力观 | 时间观 | 美与超越 | 苦难观"
}

【关键约束】
- 生成的神谕必须像"集市公平""记述历史""协作耕耘"一样，用日常语言直接宣告建设行动。`;
}
