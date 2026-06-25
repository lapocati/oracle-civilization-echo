import type {
  CognitiveOperation,
  InterpretationScope,
  OracleCategory,
  ValueAnchor,
} from '@shared/types';

export interface OracleTemplate {
  id: string;
  oracle_text: string;
  category: OracleCategory;
  intensity: number;
  interpretation_scope: InterpretationScope;
  cognitive_operation: CognitiveOperation;
  value_anchor: ValueAnchor;
}

export const ORACLE_TEMPLATES: OracleTemplate[] = [
  { id: 'L-01', oracle_text: '死亡应该被遗忘', category: '生死观', intensity: 0.7, interpretation_scope: 'worldview', cognitive_operation: 'suppress', value_anchor: '生命价值' },
  { id: 'L-02', oracle_text: '生命高于一切荣耀', category: '生死观', intensity: 0.6, interpretation_scope: 'worldview', cognitive_operation: 'amplify', value_anchor: '生命价值' },
  { id: 'L-03', oracle_text: '牺牲值得永远歌颂', category: '生死观', intensity: 0.7, interpretation_scope: 'institution', cognitive_operation: 'sanctify', value_anchor: '集体主义' },
  { id: 'L-04', oracle_text: '祖先的灵魂就在身边', category: '生死观', intensity: 0.5, interpretation_scope: 'worldview', cognitive_operation: 'amplify', value_anchor: '传统性' },
  { id: 'O-01', oracle_text: '统一比自由更重要', category: '秩序观', intensity: 0.8, interpretation_scope: 'institution', cognitive_operation: 'amplify', value_anchor: '秩序' },
  { id: 'O-02', oracle_text: '法律高于人情', category: '秩序观', intensity: 0.7, interpretation_scope: 'institution', cognitive_operation: 'amplify', value_anchor: '秩序' },
  { id: 'O-03', oracle_text: '混乱中也能诞生秩序', category: '秩序观', intensity: 0.6, interpretation_scope: 'behavior', cognitive_operation: 'reframe', value_anchor: '秩序' },
  { id: 'O-04', oracle_text: '权力必须受到怀疑', category: '秩序观', intensity: 0.5, interpretation_scope: 'worldview', cognitive_operation: 'question', value_anchor: '自由' },
  { id: 'T-01', oracle_text: '真理应该被质疑', category: '真理观', intensity: 0.6, interpretation_scope: 'worldview', cognitive_operation: 'question', value_anchor: '好奇心' },
  { id: 'T-02', oracle_text: '知识属于所有人', category: '真理观', intensity: 0.7, interpretation_scope: 'institution', cognitive_operation: 'amplify', value_anchor: '好奇心' },
  { id: 'T-03', oracle_text: '有些真理不容怀疑', category: '真理观', intensity: 0.8, interpretation_scope: 'institution', cognitive_operation: 'suppress', value_anchor: '信仰' },
  { id: 'H-01', oracle_text: '痛苦不值得铭记', category: '幸福观', intensity: 0.6, interpretation_scope: 'worldview', cognitive_operation: 'suppress', value_anchor: '生命价值' },
  { id: 'H-02', oracle_text: '欲望应该被克制', category: '幸福观', intensity: 0.5, interpretation_scope: 'behavior', cognitive_operation: 'suppress', value_anchor: '秩序' },
  { id: 'H-03', oracle_text: '满足是一种美德', category: '幸福观', intensity: 0.4, interpretation_scope: 'behavior', cognitive_operation: 'amplify', value_anchor: '传统性' },
  { id: 'P-01', oracle_text: '统治者的权力来自上天', category: '权力观', intensity: 0.7, interpretation_scope: 'institution', cognitive_operation: 'sanctify', value_anchor: '信仰' },
  { id: 'P-02', oracle_text: '没有人该拥有绝对权力', category: '权力观', intensity: 0.6, interpretation_scope: 'worldview', cognitive_operation: 'question', value_anchor: '自由' },
  { id: 'TM-01', oracle_text: '过去应该被抛弃', category: '时间观', intensity: 0.7, interpretation_scope: 'worldview', cognitive_operation: 'suppress', value_anchor: '好奇心' },
  { id: 'TM-02', oracle_text: '只有当下是真实的', category: '时间观', intensity: 0.5, interpretation_scope: 'worldview', cognitive_operation: 'reframe', value_anchor: '自由' },
  { id: 'AE-01', oracle_text: '美是唯一的救赎', category: '美与超越', intensity: 0.6, interpretation_scope: 'worldview', cognitive_operation: 'sanctify', value_anchor: '信仰' },
  { id: 'AE-02', oracle_text: '每个人心中都有神性', category: '美与超越', intensity: 0.5, interpretation_scope: 'worldview', cognitive_operation: 'amplify', value_anchor: '信仰' },
  { id: 'SU-01', oracle_text: '苦难是必要的试炼', category: '苦难观', intensity: 0.7, interpretation_scope: 'worldview', cognitive_operation: 'reframe', value_anchor: '传统性' },
  { id: 'SU-02', oracle_text: '不幸是随机的没有意义', category: '苦难观', intensity: 0.5, interpretation_scope: 'worldview', cognitive_operation: 'question', value_anchor: '好奇心' },
];

export const ORACLE_TEMPLATE_MAP = Object.fromEntries(
  ORACLE_TEMPLATES.map((t) => [t.id, t]),
) as Record<string, OracleTemplate>;

export function pickRandomTemplate(
  excludeCategories: OracleCategory[] = [],
): OracleTemplate {
  const pool = ORACLE_TEMPLATES.filter(
    (t) => !excludeCategories.includes(t.category),
  );
  const candidates = pool.length > 0 ? pool : ORACLE_TEMPLATES;
  return candidates[Math.floor(Math.random() * candidates.length)]!;
}

export function pickRandomTemplateId(
  excludeCategories: OracleCategory[] = [],
): string {
  return pickRandomTemplate(excludeCategories).id;
}
