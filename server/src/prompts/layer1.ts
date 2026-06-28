export function buildLayer1Prompt(playerInput: string): string {
  return `你是一个神谕解释器。你的任务是把玩家输入的任何语句翻译成一个标准的"价值观种子"。

【输入】
玩家的原始输入：${playerInput}

【输出格式】
严格按以下 JSON 结构输出，不要添加任何额外文字：

{
  "oracle_text": "标准化后的神谕文本（保持原文的核心意图，仅做措辞规范化，不做含义扭曲）",
  "category": "生死观 | 秩序观 | 真理观 | 幸福观 | 权力观 | 时间观 | 美与超越 | 苦难观",
  "intensity": 0.0-1.0之间的数值（表达神谕的激进程度，0=温和建议，1=绝对律令），
  "semantic_origin": "preset 或 freeform",
  "interpretation_scope": "worldview | behavior | institution",
  "cognitive_operation": "amplify | suppress | reframe | sanctify | question",
  "value_anchor": "自由 | 秩序 | 信仰 | 生命价值 | 集体主义 | 好奇心 | 战争倾向 | 传统性",
  "polarity": "benign | malign | neutral"
}

【字段说明】
- oracle_text：保持原文核心意图，措辞可规范化。
- category：选择最接近的价值观类别。
- intensity：神谕的绝对程度。
- interpretation_scope：worldview / behavior / institution
- cognitive_operation：amplify / suppress / reframe / sanctify / question
- value_anchor：最主要冲击的隐藏状态维度。
- polarity：神谕对村民福祉的倾向。
  - benign：赐福、团结、丰收、互助、休养生息、建设性律令等
  - malign：血祭、焚毁、驱逐、献祭、压制、毁灭、奴役、以弱为食等
  - neutral：模糊、双向或难以判定好坏的谕旨

【关键约束】
1. 禁止在标准化过程中改变玩家的核心意图。
2. 如果玩家输入过于模糊、无明确语义（如单个标点、纯数字、无意义重复字符），不要输出 JSON，改为输出：{"error":"invalid_input"}
3. 如果玩家输入过于模糊但有部分语义，intensity 不超过 0.5。
4. 如果玩家输入带有明显的结果性质，interpretation_scope 仍应设为 worldview 或 behavior。
5. oracle_text 禁止输出提示词占位语（如「标准化后的神谕文本」等元描述）。
6. polarity 须忠实反映玩家输入的核心意图，不得将明显恶意的谕旨标为 benign。`;
}
