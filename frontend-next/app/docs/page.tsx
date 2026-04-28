'use client';
import AppLayout from '@/components/layout/AppLayout';
import { useRouter } from 'next/navigation';

const SECTIONS = [
  {
    icon: '📂',
    title: 'Getting Started',
    items: [
      { title: 'Upload your CSV', desc: 'Click "Upload Data" → drag & drop any CSV file. FairSight auto-detects headers, groups, and outcome columns.' },
      { title: 'Review detected columns', desc: 'The system heuristically identifies sensitive attributes (gender, caste, age, etc.) and the target/outcome column.' },
      { title: 'Confirm and run audit', desc: 'Review the detected attributes, adjust if needed, and click "Run Audit". Results are instant.' },
    ],
  },
  {
    icon: '⚖️',
    title: 'Fairness Metrics',
    items: [
      { title: 'Statistical Parity Difference (SPD)', desc: 'Measures difference in approval rates between groups. SPD ≤ 0.1 is the fairness threshold.' },
      { title: 'Disparate Impact Ratio (DIR)', desc: 'Ratio of approval rates. DIR ≥ 0.8 is required by the "4/5ths Rule" standard.' },
      { title: 'Fairness Score', desc: '100 − avg(SPD × 100) across all sensitive attrs. Higher = fairer overall.' },
    ],
  },
  {
    icon: '🧪',
    title: 'Experiment Lab',
    items: [
      { title: 'Reweighting', desc: 'Assigns sample weights to balance group representation in training data.' },
      { title: 'SMOTE', desc: 'Generates synthetic samples for underrepresented groups.' },
      { title: 'Disparate Impact Remover', desc: 'Transforms feature values to remove correlation with sensitive attributes.' },
      { title: 'Calibrated Equalized Odds', desc: 'Post-processes predictions to equalize false positive/negative rates across groups.' },
    ],
  },
  {
    icon: '🔒',
    title: 'Privacy & Security',
    items: [
      { title: 'Client-side analysis', desc: 'All CSV parsing and bias computation happens in your browser. Data never leaves your device.' },
      { title: 'localStorage persistence', desc: 'Audit results are stored locally. Clear anytime via Settings → Danger Zone.' },
      { title: 'DPDP 2023 aligned', desc: 'FairSight follows India\'s Digital Personal Data Protection Act 2023 guidelines.' },
    ],
  },
];

export default function DocsPage() {
  const router = useRouter();
  return (
    <AppLayout>
      <div className="page-header">
        <h1 className="page-title">📘 Documentation</h1>
        <p className="page-subtitle">Complete guide to using FairSight AI 3.0</p>
      </div>

      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
        {/* Quick nav */}
        <div style={{ width: 180, flexShrink: 0 }}>
          {SECTIONS.map(s => (
            <a key={s.title} href={`#${s.title}`}
              style={{ display: 'block', padding: '8px 12px', borderRadius: 8, marginBottom: 4, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', textDecoration: 'none' }}
              onMouseEnter={e => { (e.target as HTMLAnchorElement).style.color = 'var(--blue)'; }}
              onMouseLeave={e => { (e.target as HTMLAnchorElement).style.color = 'var(--text-secondary)'; }}>
              {s.icon} {s.title}
            </a>
          ))}
          <button className="btn btn-primary btn-sm" style={{ width: '100%', marginTop: 16 }} onClick={() => router.push('/upload')}>
            🚀 Try it now
          </button>
        </div>

        {/* Content */}
        <div style={{ flex: 1 }}>
          {SECTIONS.map(s => (
            <div key={s.title} id={s.title} className="card" style={{ marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 17, marginBottom: 16 }}>
                {s.icon} {s.title}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {s.items.map((item, i) => (
                  <div key={i} style={{ padding: '12px 16px', background: 'rgba(255,255,255,0.03)', borderRadius: 8, borderLeft: '3px solid var(--blue)' }}>
                    <div style={{ fontWeight: 600, marginBottom: 4, fontSize: 14 }}>{item.title}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>{item.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
