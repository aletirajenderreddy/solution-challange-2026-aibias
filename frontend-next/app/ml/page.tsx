'use client';
import AppLayout from '@/components/layout/AppLayout';

const ML_PIPELINE = [
  { step: 1, name: 'bias_detector.py', desc: 'Computes Statistical Parity Difference, Equal Opportunity Difference, Disparate Impact Ratio, FPR/FNR per sensitive group', lang: 'Python', libs: ['fairlearn', 'numpy', 'pandas'], color: 'var(--blue)' },
  { step: 2, name: 'proxy_detector.py', desc: 'Detects proxy correlations: pincode→income, surname→caste/religion, district→tribe, using mutual information and χ² tests', lang: 'Python', libs: ['sklearn', 'scipy', 'pandas'], color: 'var(--amber)' },
  { step: 3, name: 'shap_explainer.py', desc: 'Computes SHAP values using TreeExplainer / KernelExplainer, returns top-10 features with direction (positive/negative)', lang: 'Python', libs: ['shap', 'sklearn'], color: 'var(--purple)' },
  { step: 4, name: 'intersectional_detector.py', desc: 'Analyses bias across combined sensitive attributes (e.g. female + low-caste), up to MAX_INTERSECTION_DEPTH combinations', lang: 'Python', libs: ['itertools', 'pandas', 'fairlearn'], color: 'var(--cyan)' },
  { step: 5, name: 'mitigation_service.py', desc: 'Pre-processing: SMOTE resampling, reweighting. In-processing: ExponentiatedGradient. Post-processing: ThresholdOptimizer', lang: 'Python', libs: ['fairlearn', 'imbalanced-learn'], color: 'var(--emerald)' },
  { step: 6, name: 'counterfactual_service.py', desc: 'Simulates feature value changes and detects prediction flips to quantify individual fairness violations', lang: 'Python', libs: ['sklearn', 'numpy'], color: 'var(--rose)' },
];

const METRICS_INFO = [
  {
    name: 'Statistical Parity Difference',
    formula: 'P(ŷ=1|A=0) − P(ŷ=1|A=1)',
    ideal: '0 (perfect parity)',
    threshold: '|value| > 0.1 = concern',
    india: 'Most critical for loan, hiring, insurance use cases',
  },
  {
    name: 'Equal Opportunity Difference',
    formula: 'TPR(A=0) − TPR(A=1)',
    ideal: '0',
    threshold: '|value| > 0.05 = concern',
    india: 'Critical for education, healthcare access',
  },
  {
    name: 'Disparate Impact Ratio',
    formula: 'P(ŷ=1|A=0) / P(ŷ=1|A=1)',
    ideal: '1.0',
    threshold: '< 0.8 or > 1.25 = concern (80% rule)',
    india: 'US 4/5ths rule adapted for Indian context',
  },
  {
    name: 'False Positive Rate Difference',
    formula: 'FPR(A=0) − FPR(A=1)',
    ideal: '0',
    threshold: '|value| > 0.05 = concern',
    india: 'Critical for predictive policing, fraud detection',
  },
];

export default function MLPage() {
  return (
    <AppLayout>
      <div className="page-header">
        <h1 className="page-title">🤖 ML & Bias Engine</h1>
        <p className="page-subtitle">Core machine learning pipeline modules, fairness metrics, and mitigation techniques</p>
      </div>

      {/* Pipeline Architecture */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ fontWeight: 700, marginBottom: 20, fontSize: 16 }}>10-Step ML Pipeline Architecture</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {ML_PIPELINE.map(m => (
            <div key={m.step} style={{ display: 'flex', gap: 16, padding: '16px', background: 'rgba(255,255,255,0.025)', borderRadius: 10, border: `1px solid ${m.color}30` }}>
              <div style={{ width: 36, height: 36, borderRadius: 8, background: `${m.color}20`, border: `1px solid ${m.color}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: m.color, flexShrink: 0 }}>{m.step}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: 'monospace', fontWeight: 700, color: m.color, marginBottom: 4 }}>{m.name}</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 8 }}>{m.desc}</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {m.libs.map(lib => <span key={lib} style={{ padding: '2px 8px', borderRadius: 4, background: 'rgba(255,255,255,0.06)', fontSize: 11, fontFamily: 'monospace', color: 'var(--text-muted)' }}>{lib}</span>)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Metrics Reference */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ fontWeight: 700, marginBottom: 16, fontSize: 16 }}>Fairness Metrics Reference</div>
        <div className="grid grid-2">
          {METRICS_INFO.map((m, i) => (
            <div key={i} style={{ padding: 16, background: 'rgba(255,255,255,0.025)', borderRadius: 10, border: '1px solid var(--border)' }}>
              <div style={{ fontWeight: 700, color: 'var(--blue)', marginBottom: 10 }}>{m.name}</div>
              <div style={{ marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Formula</span>
                <div style={{ fontFamily: 'monospace', fontSize: 13, color: 'var(--text-primary)', marginTop: 2 }}>{m.formula}</div>
              </div>
              <div style={{ marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Ideal value</span>
                <div style={{ fontSize: 13, color: 'var(--emerald)', marginTop: 2 }}>{m.ideal}</div>
              </div>
              <div style={{ marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Threshold</span>
                <div style={{ fontSize: 13, color: 'var(--amber)', marginTop: 2 }}>{m.threshold}</div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', background: 'rgba(255,255,255,0.03)', padding: '6px 10px', borderRadius: 6, borderLeft: '2px solid var(--blue)' }}>
                🇮🇳 {m.india}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Proxy Variables */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ fontWeight: 700, marginBottom: 16 }}>India-Specific Proxy Variables</div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Feature</th><th>Proxies For</th><th>Detection Method</th><th>Risk</th></tr></thead>
            <tbody>
              {[
                ['pincode', 'Income, Religion, Caste cluster', 'Spatial clustering + MI', 'High'],
                ['surname / last name', 'Caste, Religion, Community', 'NLP surname classification', 'Critical'],
                ['district / village', 'Scheduled Tribe, Poverty level', 'Census mapping', 'High'],
                ['mother tongue / language', 'Religion, Region, Ethnicity', 'Linguistic correlation', 'Medium'],
                ['educational institution', 'Caste (reservation categories)', 'Institution classification', 'Medium'],
                ['occupation category', 'Caste (traditional occupations)', 'Occupation-caste mapping', 'High'],
              ].map(([feat, proxy, method, risk], i) => (
                <tr key={i}>
                  <td style={{ fontFamily: 'monospace', color: 'var(--blue)' }}>{feat}</td>
                  <td style={{ color: 'var(--text-primary)' }}>{proxy}</td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{method}</td>
                  <td><span className={`badge badge-${risk.toLowerCase()}`}>{risk}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mitigation Techniques */}
      <div className="card">
        <div style={{ fontWeight: 700, marginBottom: 16 }}>Mitigation Techniques</div>
        <div className="grid grid-3">
          {[
            { phase: 'Pre-Processing', color: 'var(--blue)', techniques: ['SMOTE Oversampling', 'Reweighting (sample weights)', 'Stratified subsampling', 'Feature removal'], desc: 'Applied before model training to balance data distribution.' },
            { phase: 'In-Processing', color: 'var(--purple)', techniques: ['ExponentiatedGradient', 'GridSearch (fairlearn)', 'Adversarial debiasing', 'Prejudice remover'], desc: 'Fairness constraints embedded into the model training loop.' },
            { phase: 'Post-Processing', color: 'var(--emerald)', techniques: ['ThresholdOptimizer', 'Calibrated EqualOdds', 'Reject Option Classification', 'Score recalibration'], desc: 'Adjust model predictions after training to meet fairness targets.' },
          ].map((m, i) => (
            <div key={i} style={{ padding: 16, borderRadius: 10, border: `1px solid ${m.color}30`, background: `${m.color}08` }}>
              <div style={{ fontWeight: 700, color: m.color, marginBottom: 8 }}>{m.phase}</div>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: 12 }}>{m.desc}</p>
              {m.techniques.map(t => (
                <div key={t} style={{ display: 'flex', gap: 8, padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.04)', fontSize: 13 }}>
                  <span style={{ color: m.color }}>▸</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{t}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
