import type { OracleSeed } from '@shared/types.js';

export function buildRecommendCard2Prompt(activeOracleWindow: OracleSeed[]): string {
  const windowText = activeOracleWindow
    .map((s) => `- id=${s.id} | "${s.oracle_text}" | ${s.category}`)
    .join('\n');

  return `你是一个神谕推荐系统。基于以下信息，为见证者推荐一条"呼应历史"的新神谕：

【活跃神谕窗口（最近4条）】
${windowText || '（空）'}

【说明】
从上述活跃神谕中选择一条作为"种子"，为玩家生成一条"延续/深化/修正"该方向的新神谕。
- 可以是对原神谕的深化
- 可以是修正
- 可以是泛化

输出格式：
{
  "recommended_oracle": "新神谕文本（一句话，≤10个汉字，无逗号，表达必须直白、无歧义）",
  "seed_oracle_id": "基于哪条活跃神谕生成的",
  "relation": "deepen | revise | generalize",
  "rationale": "为什么推荐这条（内部用，不展示给玩家）",
  "category": "生死观 | 秩序观 | 真理观 | 幸福观 | 权力观 | 时间观 | 美与超越 | 苦难观"
}

【关键约束】
- 生成的神谕必须像"法律高于人情""知识属于所有人"一样，用日常语言直接宣告一个立场。`;
}
