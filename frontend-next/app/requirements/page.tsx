'use client';
import AppLayout from '@/components/layout/AppLayout';

const REQUIREMENTS = [
  {
    section: 'A. Data Analysis',
    color: '#06b6d4',
    items: [
      { id: 'DA-01', req: 'Upload CSV, JSON, DB datasets', priority: 'P0', status: 'done' },
      { id: 'DA-02', req: 'Detect sensitive attributes: gender, caste, religion, age, pincode', priority: 'P0', status: 'done' },
      { id: 'DA-03', req: 'Detect class imbalance', priority: 'P0', status: 'done' },
      { id: 'DA-04', req: 'Detect missing values', priority: 'P0', status: 'done' },
      { id: 'DA-05', req: 'Detect skewed distributions', priority: 'P1', status: 'done' },
      { id: 'DA-06', req: 'Detect proxy variables (pincode→income, surname→caste)', priority: 'P0', status: 'done' },
    ],
  },
  {
    section: 'B. Fairness Metrics',
    color: '#3b82f6',
    items: [
      { id: 'FM-01', req: 'Statistical Parity Difference', priority: 'P0', status: 'done' },
      { id: 'FM-02', req: 'Equal Opportunity Difference', priority: 'P0', status: 'done' },
      { id: 'FM-03', req: 'Disparate Impact Ratio', priority: 'P0', status: 'done' },
      { id: 'FM-04', req: 'False Positive / Negative Rate Difference', priority: 'P1', status: 'done' },
      { id: 'FM-05', req: 'Severity classification (low/medium/high/critical)', priority: 'P0', status: 'done' },
      { id: 'FM-06', req: 'Disadvantaged group identification', priority: 'P0', status: 'done' },
    ],
  },
  {
    section: 'C. Model Bias Analysis',
    color: '#8b5cf6',
    items: [
      { id: 'MB-01', req: 'Accept ML model predictions', priority: 'P0', status: 'done' },
      { id: 'MB-02', req: 'Compare outcomes across sensitive groups', priority: 'P0', status: 'done' },
      { id: 'MB-03', req: 'Intersectional bias (multi-attribute)', priority: 'P1', status: 'done' },
    ],
  },
  {
    section: 'D. Bias Risk System',
    color: '#f59e0b',
    items: [
      { id: 'BR-01', req: 'Assign composite Risk Score (0–100)', priority: 'P0', status: 'done' },
      { id: 'BR-02', req: 'Explain causes of bias', priority: 'P0', status: 'done' },
      { id: 'BR-03', req: 'Highlight responsible features', priority: 'P0', status: 'done' },
      { id: 'BR-04', req: 'AI narrative generation (Gemini + DeepSeek fallback)', priority: 'P1', status: 'done' },
    ],
  },
  {
    section: 'E. Mitigation',
    color: '#10b981',
    items: [
      { id: 'MT-01', req: 'Pre-processing: resampling / reweighting', priority: 'P0', status: 'done' },
      { id: 'MT-02', req: 'In-processing: fairlearn models', priority: 'P1', status: 'done' },
      { id: 'MT-03', req: 'Post-processing: threshold optimisation', priority: 'P1', status: 'done' },
      { id: 'MT-04', req: 'Before vs After comparison', priority: 'P0', status: 'done' },
    ],
  },
  {
    section: 'F. Explainability',
    color: '#f43f5e',
    items: [
      { id: 'EX-01', req: 'SHAP top-10 feature importance', priority: 'P0', status: 'done' },
      { id: 'EX-02', req: 'LIME explanations (optional)', priority: 'P2', status: 'planned' },
      { id: 'EX-03', req: 'Feature impact explanations', priority: 'P0', status: 'done' },
      { id: 'EX-04', req: 'Counterfactual "what-if" simulator', priority: 'P1', status: 'done' },
    ],
  },
  {
    section: 'G. Reporting',
    color: '#06b6d4',
    items: [
      { id: 'RP-01', req: 'Dashboard with live charts', priority: 'P0', status: 'done' },
      { id: 'RP-02', req: 'PDF report export', priority: 'P0', status: 'done' },
      { id: 'RP-03', req: 'Excel export', priority: 'P1', status: 'done' },
      { id: 'RP-04', req: 'Structured JSON output', priority: 'P0', status: 'done' },
    ],
  },
  {
    section: 'H. Compliance',
    color: '#8b5cf6',
    items: [
      { id: 'CP-01', req: 'India DPDP Act 2023 mapping', priority: 'P0', status: 'done' },
      { id: 'CP-02', req: 'GDPR alignment', priority: 'P1', status: 'done' },
      { id: 'CP-03', req: 'EU AI Act conformity', priority: 'P1', status: 'done' },
      { id: 'CP-04', req: 'SDG 10 & 16 scoring', priority: 'P2', status: 'planned' },
    ],
  },
];

const STATUS_STYLE: Record<string, string> = {
  done: 'badge-done',
  planned: 'badge-queued',
  'in-progress': 'badge-running',
};

const PRIORITY_STYLE: Record<string, string> = {
  P0: 'badge-high',
  P1: 'badge-medium',
  P2: 'badge-low',
};

export default function RequirementsPage() {
  const total = REQUIREMENTS.flatMap(r => r.items).length;
  const done = REQUIREMENTS.flatMap(r => r.items).filter(i => i.status === 'done').length;
  const pct = Math.round((done / total) * 100);

  return (
    <AppLayout>
      <div className="page-header">
        <h1 className="page-title">📋 Requirements</h1>
        <p className="page-subtitle">FairSight AI 3.0 — Full system requirements with implementation status</p>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>Implementation Progress</div>
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>{done} of {total} requirements implemented</div>
          </div>
          <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--emerald)' }}>{pct}%</div>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${pct}%`, background: 'linear-gradient(90deg, var(--emerald), var(--blue))' }} />
        </div>
      </div>

      {REQUIREMENTS.map(section => (
        <div key={section.section} className="card" style={{ marginBottom: 20, borderTop: `3px solid ${section.color}` }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: section.color, marginBottom: 16 }}>{section.section}</div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>ID</th><th>Requirement</th><th>Priority</th><th>Status</th></tr></thead>
              <tbody>
                {section.items.map(item => (
                  <tr key={item.id}>
                    <td style={{ fontFamily: 'monospace', color: section.color }}>{item.id}</td>
                    <td style={{ color: 'var(--text-primary)' }}>{item.req}</td>
                    <td><span className={`badge ${PRIORITY_STYLE[item.priority]}`}>{item.priority}</span></td>
                    <td><span className={`badge ${STATUS_STYLE[item.status]}`}>{item.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </AppLayout>
  );
}
