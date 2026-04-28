export interface Audit {
  id: string;
  user_id: string;
  org_id?: string;
  use_case: string;
  status: 'queued' | 'running' | 'done' | 'failed';
  fairness_score?: number;
  risk_level?: 'low' | 'medium' | 'high' | 'critical';
  report_json?: AuditReport;
  created_at: string;
  updated_at?: string;
}

export interface AuditReport {
  metrics: FairnessMetrics;
  proxies: ProxyResult[];
  shap_features: ShapFeature[];
  intersectional_bias: IntersectionalBias[];
  mitigation_results: MitigationResult;
  compliance: ComplianceResult;
  pipeline_steps: PipelineStep[];
  narrative?: string;
}

export interface FairnessMetrics {
  statistical_parity_difference: MetricValue;
  equal_opportunity_difference: MetricValue;
  disparate_impact_ratio: MetricValue;
  false_positive_rate_diff: MetricValue;
  false_negative_rate_diff: MetricValue;
}

export interface MetricValue {
  value: number;
  disadvantaged_group: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export interface ProxyResult {
  feature: string;
  proxy_for: string;
  correlation: number;
  risk: 'low' | 'medium' | 'high';
}

export interface ShapFeature {
  feature: string;
  importance: number;
  direction: 'positive' | 'negative';
}

export interface IntersectionalBias {
  group: string;
  attributes: string[];
  bias_score: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export interface MitigationResult {
  pre_processing?: { technique: string; score_before: number; score_after: number };
  in_processing?: { technique: string; score_before: number; score_after: number };
  post_processing?: { technique: string; score_before: number; score_after: number };
}

export interface ComplianceResult {
  dpdp_2023: ComplianceItem[];
  gdpr: ComplianceItem[];
  eu_ai_act: ComplianceItem[];
  sdg_score: number;
}

export interface ComplianceItem {
  requirement: string;
  status: 'pass' | 'fail' | 'warning';
  detail: string;
}

export interface PipelineStep {
  step: number;
  name: string;
  status: 'pending' | 'running' | 'done' | 'failed';
  duration_ms?: number;
}

export interface DashboardStats {
  total_audits: number;
  avg_fairness_score: number;
  high_risk_count: number;
  completed_this_week: number;
}
