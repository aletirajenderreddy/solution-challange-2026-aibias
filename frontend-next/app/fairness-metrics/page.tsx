'use client';
import AppLayout from '@/components/layout/AppLayout';

const METRICS = [
  {
    name: 'Statistical Parity Difference',
    abbr: 'SPD',
    icon: '⚖️',
    color: 'var(--blue)',
    formula: 'P(ŷ=1|A=0) − P(ŷ=1|A=1)',
    ideal: '0',
    concern: '|val| > 0.1',
    severity: { low: '< 0.05', medium: '0.05–0.1', high: '0.1–0.2', critical: '> 0.2' },
    desc: 'Measures whether the proportion of positive outcomes is equal across groups. The most fundamental fairness metric.',
    realWorld: 'If 70% of men get loans approved but only 45% of women do, SPD = 0.25 — HIGH BIAS.',
    fix: 'Reweighting samples or post-processing threshold optimization per group',
    aif360: 'BinaryLabelDatasetMetric.statistical_parity_difference()',
  },
  {
    name: 'Equal Opportunity Difference',
    abbr: 'EOD',
    icon: '🎯',
    color: 'var(--emerald)',
    formula: 'TPR(A=0) − TPR(A=1)',
    ideal: '0',
    concern: '|val| > 0.05',
    severity: { low: '< 0.03', medium: '0.03–0.07', high: '0.07–0.15', critical: '> 0.15' },
    desc: 'Measures whether qualified individuals from all groups have an equal chance of receiving a positive outcome.',
    realWorld: 'If 80% of qualified men get hired but only 55% of qualified women do, EOD = 0.25 — HIGH BIAS.',
    fix: 'Equalized Odds post-processing or adversarial debiasing during training',
    aif360: 'ClassificationMetric.equal_opportunity_difference()',
  },
  {
    name: 'Disparate Impact Ratio',
    abbr: 'DI',
    icon: '📏',
    color: 'var(--amber)',
    formula: 'P(ŷ=1|A=0) / P(ŷ=1|A=1)',
    ideal: '1.0',
    concern: '< 0.8 or > 1.25',
    severity: { low: '0.9–1.1', medium: '0.8–0.9 or 1.1–1.2', high: '0.7–0.8 or 1.2–1.4', critical: '< 0.7 or > 1.4' },
    desc: 'The 80% Rule from US employment law. Ratio of positive outcome rates between groups. < 0.8 is legally concerning.',
    realWorld: 'If 60% of General category get credit but only 40% of SC/ST do: DI = 0.67 — BIAS DETECTED.',
    fix: 'SMOTE oversampling for underrepresented groups or score recalibration',
    aif360: 'BinaryLabelDatasetMetric.disparate_impact()',
  },
  {
    name: 'False Positive Rate Difference',
    abbr: 'FPR-D',
    icon: '❌',
    color: 'var(--rose)',
    formula: 'FPR(A=0) − FPR(A=1)',
    ideal: '0',
    concern: '|val| > 0.05',
    severity: { low: '< 0.03', medium: '0.03–0.07', high: '0.07–0.15', critical: '> 0.15' },
    desc: 'Measures whether the model flags innocent people at different rates across groups. Critical for predictive policing.',
    realWorld: 'If the model wrongly flags 20% of SC individuals but only 5% of General — FPR-D = 0.15 — HIGH BIAS.',
    fix: 'ThresholdOptimizer to equalize false positive rates across groups',
    aif360: 'ClassificationMetric.false_positive_rate_difference()',
  },
  {
    name: 'False Negative Rate Difference',
    abbr: 'FNR-D',
    icon: '⚠️',
    color: 'var(--purple)',
    formula: 'FNR(A=0) − FNR(A=1)',
    ideal: '0',
    concern: '|val| > 0.05',
    severity: { low: '< 0.03', medium: '0.03–0.07', high: '0.07–0.15', critical: '> 0.15' },
    desc: 'Measures whether qualified candidates from certain groups are being missed (false negatives) at different rates.',
    realWorld: 'Healthcare triage: If 15% of female patients are wrongly classified as low-risk vs 5% of males — HIGH BIAS.',
    fix: 'Adjust classification thresholds per group to equalize miss rates',
    aif360: 'ClassificationMetric.false_negative_rate_difference()',
  },
];

export default function FairnessMetricsPage() {
  return (
    <AppLayout>
      <div className="page-header">
        <h1 className="page-title">⚖️ Fairness Metrics</h1>
        <p className="page-subtitle">Reference guide for all fairness metrics computed by FairSight with IBM AIF360</p>
      </div>

      <div className="alert alert-info" style={{ marginBottom: 24 }}>
        All metrics are computed per sensitive attribute using <strong>IBM AI Fairness 360 (AIF360)</strong>. 
        Values are computed for each privileged vs unprivileged group pair.
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {METRICS.map((m, i) => (
          <div key={i} className="card" style={{ borderLeft: `4px solid ${m.color}` }}>
            <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', marginBottom: 16, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 32 }}>{m.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
                  <span style={{ fontWeight: 800, fontSize: 17 }}>{m.name}</span>
                  <span style={{ padding: '2px 8px', borderRadius: 99, background: `${m.color}20`, color: m.color, fontSize: 12, fontWeight: 700 }}>{m.abbr}</span>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.6 }}>{m.desc}</p>
              </div>
            </div>

            <div className="grid grid-2" style={{ gap: 16 }}>
              <div>
                <div style={{ display: 'flex', gap: 16, marginBottom: 12, flexWrap: 'wrap' }}>
                  <div style={{ padding: '10px 14px', background: 'rgba(0,0,0,0.3)', borderRadius: 8, flex: 1 }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>FORMULA</div>
                    <code style={{ fontSize: 13, color: m.color }}>{m.formula}</code>
                  </div>
                  <div style={{ padding: '10px 14px', background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 8 }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>IDEAL</div>
                    <code style={{ fontSize: 13, color: 'var(--emerald)' }}>{m.ideal}</code>
                  </div>
                  <div style={{ padding: '10px 14px', background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 8 }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>CONCERN</div>
                    <code style={{ fontSize: 13, color: 'var(--amber)' }}>{m.concern}</code>
                  </div>
                </div>
                <div style={{ padding: '12px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>🌍 REAL-WORLD EXAMPLE</div>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{m.realWorld}</p>
                </div>
              </div>
              <div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600 }}>SEVERITY THRESHOLDS</div>
                  {Object.entries(m.severity).map(([level, range]) => (
                    <div key={level} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', borderRadius: 6, marginBottom: 4, background: 'rgba(255,255,255,0.03)' }}>
                      <span className={`badge badge-${level}`}>{level}</span>
                      <code style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{range}</code>
                    </div>
                  ))}
                </div>
                <div style={{ padding: '10px 14px', background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.15)', borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>🔵 AIF360 METHOD</div>
                  <code style={{ fontSize: 11, color: 'var(--blue)' }}>{m.aif360}</code>
                </div>
                <div style={{ marginTop: 10, padding: '10px 14px', background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)', borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>🛠 RECOMMENDED FIX</div>
                  <p style={{ fontSize: 12, color: 'var(--emerald)' }}>{m.fix}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </AppLayout>
  );
}
