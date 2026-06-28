import type {
  CognitiveOperation,
  InterpretationScope,
  OracleCategory,
  OraclePolarity,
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
  polarity: OraclePolarity;
}

/** 建设型神谕模板：推动聚落从零走向文明 */
export const ORACLE_TEMPLATES: OracleTemplate[] = [
  { id: 'W-01', oracle_text: '耕种是美德', category: '幸福观', intensity: 0.4, interpretation_scope: 'behavior', cognitive_operation: 'sanctify', value_anchor: '集体主义', polarity: 'benign' },
  { id: 'W-02', oracle_text: '引流灌溉', category: '秩序观', intensity: 0.4, interpretation_scope: 'institution', cognitive_operation: 'amplify', value_anchor: '秩序', polarity: 'benign' },
  { id: 'W-03', oracle_text: '储粮备荒', category: '苦难观', intensity: 0.35, interpretation_scope: 'behavior', cognitive_operation: 'amplify', value_anchor: '传统性', polarity: 'benign' },
  { id: 'W-04', oracle_text: '互助筑屋', category: '幸福观', intensity: 0.4, interpretation_scope: 'institution', cognitive_operation: 'sanctify', value_anchor: '集体主义', polarity: 'benign' },
  { id: 'W-05', oracle_text: '修路通衢', category: '秩序观', intensity: 0.4, interpretation_scope: 'institution', cognitive_operation: 'amplify', value_anchor: '秩序', polarity: 'benign' },
  { id: 'W-06', oracle_text: '集市公平', category: '秩序观', intensity: 0.45, interpretation_scope: 'institution', cognitive_operation: 'sanctify', value_anchor: '秩序', polarity: 'benign' },
  { id: 'W-07', oracle_text: '聚居为安', category: '权力观', intensity: 0.35, interpretation_scope: 'institution', cognitive_operation: 'amplify', value_anchor: '集体主义', polarity: 'benign' },
  { id: 'W-08', oracle_text: '节庆凝聚', category: '美与超越', intensity: 0.4, interpretation_scope: 'institution', cognitive_operation: 'sanctify', value_anchor: '集体主义', polarity: 'benign' },
  { id: 'W-09', oracle_text: '勤劳为本', category: '幸福观', intensity: 0.4, interpretation_scope: 'behavior', cognitive_operation: 'sanctify', value_anchor: '传统性', polarity: 'benign' },
  { id: 'W-10', oracle_text: '诚实待人', category: '真理观', intensity: 0.35, interpretation_scope: 'behavior', cognitive_operation: 'amplify', value_anchor: '秩序', polarity: 'benign' },
  { id: 'W-11', oracle_text: '敬老为礼', category: '美与超越', intensity: 0.4, interpretation_scope: 'behavior', cognitive_operation: 'sanctify', value_anchor: '传统性', polarity: 'benign' },
  { id: 'W-12', oracle_text: '分享有余', category: '幸福观', intensity: 0.35, interpretation_scope: 'behavior', cognitive_operation: 'amplify', value_anchor: '集体主义', polarity: 'benign' },
  { id: 'W-13', oracle_text: '记述历史', category: '时间观', intensity: 0.4, interpretation_scope: 'institution', cognitive_operation: 'amplify', value_anchor: '传统性', polarity: 'benign' },
  { id: 'W-14', oracle_text: '传授技艺', category: '真理观', intensity: 0.4, interpretation_scope: 'institution', cognitive_operation: 'amplify', value_anchor: '好奇心', polarity: 'benign' },
  { id: 'W-15', oracle_text: '观察天象', category: '时间观', intensity: 0.35, interpretation_scope: 'worldview', cognitive_operation: 'question', value_anchor: '好奇心', polarity: 'neutral' },
  { id: 'W-16', oracle_text: '畜牧繁生', category: '生死观', intensity: 0.4, interpretation_scope: 'behavior', cognitive_operation: 'amplify', value_anchor: '生命价值', polarity: 'benign' },
  { id: 'W-17', oracle_text: '协作耕耘', category: '权力观', intensity: 0.4, interpretation_scope: 'institution', cognitive_operation: 'sanctify', value_anchor: '集体主义', polarity: 'benign' },
  { id: 'W-18', oracle_text: '公平分配', category: '秩序观', intensity: 0.45, interpretation_scope: 'institution', cognitive_operation: 'sanctify', value_anchor: '秩序', polarity: 'benign' },
  { id: 'W-19', oracle_text: '蓄水池成', category: '苦难观', intensity: 0.4, interpretation_scope: 'institution', cognitive_operation: 'reframe', value_anchor: '生命价值', polarity: 'benign' },
  { id: 'W-20', oracle_text: '礼让邻里', category: '美与超越', intensity: 0.35, interpretation_scope: 'behavior', cognitive_operation: 'amplify', value_anchor: '秩序', polarity: 'benign' },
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
