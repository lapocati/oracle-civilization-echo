export function buildRecommendCard3Prompt(
  traitDescriptions: string[],
  latestEventSummary: string,
): string {
  return `你是一个神谕推荐系统。基于以下信息，为见证者推荐一条"回应现状"的新神谕：

【当前文明倾向描述】
${traitDescriptions.join(' / ') || '（暂无）'}

【最新事件摘要】
${latestEventSummary}

【说明】
为玩家生成一条"对当下文明状况做出回应"的新神谕。

输出格式：
{
  "recommended_oracle": "新神谕文本（一句话，≤10个汉字，无逗号，表达必须直白、无歧义）",
  "responds_to": "回应的是哪个现状特征或事件",
  "stance": "reinforce | counterbalance",
  "rationale": "为什么推荐这条（内部用，不展示给玩家）",
  "category": "生死观 | 秩序观 | 真理观 | 幸福观 | 权力观 | 时间观 | 美与超越 | 苦难观"
}

【关键约束】
- 生成的神谕必须像"法律高于人情""知识属于所有人"一样，用日常语言直接宣告一个立场。`;
}
