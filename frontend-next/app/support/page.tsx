'use client';
import AppLayout from '@/components/layout/AppLayout';

const FAQS = [
  { q: 'Which CSV formats are supported?', a: 'Any CSV with a header row. FairSight auto-detects column types, sensitive attributes, and the target outcome column.' },
  { q: 'Does it work without a backend?', a: 'Yes — all bias analysis runs client-side in your browser. Results are saved in localStorage and visible across all dashboard pages instantly.' },
  { q: 'How does Google Sign-In work?', a: 'FairSight uses Firebase Authentication with Google as the primary provider. If Firebase is unavailable, it falls back to Supabase OAuth. You can also use email/password or guest mode.' },
  { q: 'What is the Fairness Score?', a: 'The fairness score is 100 minus the average Statistical Parity Difference across all sensitive attributes. Higher = fairer.' },
  { q: 'What is SPD (Statistical Parity Difference)?', a: 'SPD measures the difference in positive outcome rates between the most and least advantaged groups. SPD ≤ 0.1 is considered fair.' },
  { q: 'What is Disparate Impact Ratio?', a: 'DIR = (approval rate of least advantaged group) / (approval rate of most advantaged group). DIR ≥ 0.8 is the 4/5ths rule standard.' },
  { q: 'Can I compare mitigation techniques?', a: 'Yes — use the Experiment Lab to compare Reweighting, SMOTE, Disparate Impact Remover, and Calibrated Equalized Odds side-by-side.' },
  { q: 'Is my data secure?', a: 'All analysis runs locally in your browser. CSV data is never uploaded to a server unless you explicitly choose to sync with the backend.' },
];

export default function SupportPage() {
  return (
    <AppLayout>
      <div className="page-header">
        <h1 className="page-title">💬 Help & Support</h1>
        <p className="page-subtitle">Frequently asked questions and contact info</p>
      </div>

      <div className="grid grid-2" style={{ marginBottom: 24 }}>
        <div className="card" style={{ textAlign: 'center', padding: '32px 24px' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📧</div>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>Email Support</div>
          <div style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 16 }}>Get a response within 24 hours</div>
          <a href="mailto:support@fairsight.ai" className="btn btn-primary" style={{ textDecoration: 'none', display: 'inline-block' }}>
            Contact Support
          </a>
        </div>
        <div className="card" style={{ textAlign: 'center', padding: '32px 24px' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📘</div>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>Documentation</div>
          <div style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 16 }}>Full API reference and guides</div>
          <a href="/docs" className="btn btn-outline" style={{ textDecoration: 'none', display: 'inline-block' }}>
            View Docs →
          </a>
        </div>
      </div>

      <div className="card">
        <div style={{ fontWeight: 700, fontSize: 17, marginBottom: 20 }}>❓ Frequently Asked Questions</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {FAQS.map((faq, i) => (
            <details key={i} style={{ borderBottom: '1px solid var(--border)', paddingBottom: 0 }}>
              <summary style={{ padding: '16px 0', fontWeight: 600, fontSize: 14, cursor: 'pointer', listStyle: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {faq.q}
                <span style={{ color: 'var(--text-muted)', fontSize: 18 }}>+</span>
              </summary>
              <div style={{ paddingBottom: 16, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                {faq.a}
              </div>
            </details>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
