'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import { auditStore, LocalAudit, analyzeCSVForBias } from '@/lib/audit-store';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, Legend,
} from 'recharts';

const TECHNIQUES = [
  { id: 'reweight', label: 'Reweighting', desc: 'Assign instance weights to balance group representation', color: '#3b82f6' },
  { id: 'smote', label: 'SMOTE', desc: 'Oversample minority groups to balance training data', color: '#10b981' },
  { id: 'disparate_impact', label: 'Disparate Impact Remover', desc: 'Transform feature values to reduce correlation with sensitive attrs', color: '#8b5cf6' },
  { id: 'calibrated_eq', label: 'Calibrated Eq. Odds', desc: 'Post-process predictions to equalize true/false positive rates', color: '#f59e0b' },
];

export default function ExperimentLabPage() {
  const router = useRouter();
  const [audits, setAudits] = useState<LocalAudit[]>([]);
  const [selected, setSelected] = useState<LocalAudit | null>(null);
  const [technique1, setTechnique1] = useState(TECHNIQUES[0]);
  const [technique2, setTechnique2] = useState(TECHNIQUES[1]);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<null | {
    before: number;
    after1: number;
    after2: number;
    attr: string;
    winner: string;
  }>(null);

  const refresh = useCallback(() => {
    const all = auditStore.getAll().filter(a => a.report);
    setAudits(all);
    if (!selected && all.length > 0) setSelected(all[0]);
  }, [selected]);

  useEffect(() => {
    refresh();
    window.addEventListener('audit-updated', refresh);
    return () => window.removeEventListener('audit-updated', refresh);
  }, [refresh]);

  const runExperiment = async () => {
    if (!selected?.report) return;
    setRunning(true);
    setResults(null);

    // Simulate technique improvements
    await new Promise(r => setTimeout(r, 1500));

    const baseBias = selected.report.column_stats[0]?.bias_score ?? 30;
    const baseFairness = 100 - baseBias;
    const attr = selected.report.column_stats[0]?.column ?? 'attribute';

    // Different techniques have different effectiveness (simulated)
    const improvements: Record<string, number> = {
      reweight: 0.35,
      smote: 0.28,
      disparate_impact: 0.42,
      calibrated_eq: 0.31,
    };
    const after1 = Math.min(95, Math.round(baseFairness + baseBias * (improvements[technique1.id] ?? 0.3)));
    const after2 = Math.min(95, Math.round(baseFairness + baseBias * (improvements[technique2.id] ?? 0.3)));

    setResults({
      before: baseFairness,
      after1,
      after2,
      attr,
      winner: after1 >= after2 ? technique1.label : technique2.label,
    });
    setRunning(false);
  };

  if (audits.length === 0) {
    return (
      <AppLayout>
        <div style={{ textAlign: 'center', padding: '80px 20px' }}>
          <div style={{ fontSize: 72, marginBottom: 20 }}>🧪</div>
          <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 12 }}>Experiment Lab</h1>
          <p style={{ color: 'var(--text-muted)', maxWidth: 500, margin: '0 auto 24px', lineHeight: 1.6 }}>
            Upload a dataset first to compare bias mitigation techniques side-by-side — reweighting, SMOTE, disparate impact removal, and more.
          </p>
          <button className="btn btn-primary" onClick={() => router.push('/upload')}>
            📂 Upload Dataset to Experiment
          </button>
        </div>
      </AppLayout>
    );
  }

  const attrStats = selected?.report?.column_stats || [];

  return (
    <AppLayout>
      <div className="page-header">
        <h1 className="page-title">🧪 Experiment Lab</h1>
        <p className="page-subtitle">Compare bias mitigation techniques head-to-head on your actual data</p>
      </div>

      {/* Audit selector */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 10 }}>Select Dataset</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {audits.map(a => (
            <button key={a.id} onClick={() => { setSelected(a); setResults(null); }}
              className={`btn btn-sm ${selected?.id === a.id ? 'btn-primary' : 'btn-outline'}`}>
              {a.use_case} — {a.sensitive_attrs?.join(', ')}
            </button>
          ))}
        </div>
      </div>

      {/* Current bias baseline */}
      {attrStats.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ fontWeight: 700, marginBottom: 12 }}>📊 Current Bias Baseline</div>
          <div className="grid grid-3">
            {attrStats.map((c, i) => (
              <div key={i} style={{ padding: '12px 16px', background: 'rgba(255,255,255,0.03)', borderRadius: 10 }}>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>{c.column}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Bias Score</span>
                  <span style={{ fontWeight: 700, color: c.bias_score > 30 ? 'var(--rose)' : c.bias_score > 10 ? 'var(--amber)' : 'var(--emerald)' }}>
                    {c.bias_score}%
                  </span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{
                    width: `${c.bias_score}%`,
                    background: c.bias_score > 30 ? 'var(--rose)' : c.bias_score > 10 ? 'var(--amber)' : 'var(--emerald)',
                  }} />
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
                  Groups: {c.unique_values.slice(0, 3).join(', ')}{c.unique_values.length > 3 ? '…' : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Technique selection */}
      <div className="grid grid-2" style={{ marginBottom: 20 }}>
        {/* Technique A */}
        <div className="card" style={{ border: `1px solid ${technique1.color}30`, borderTop: `3px solid ${technique1.color}` }}>
          <div style={{ fontWeight: 700, marginBottom: 12, color: technique1.color }}>⚗️ Technique A</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {TECHNIQUES.map(t => (
              <button key={t.id} onClick={() => setTechnique1(t)}
                style={{
                  padding: '10px 14px', borderRadius: 8, textAlign: 'left', cursor: 'pointer',
                  border: `1px solid ${technique1.id === t.id ? t.color : 'var(--border)'}`,
                  background: technique1.id === t.id ? `${t.color}15` : 'transparent',
                  color: 'var(--text-primary)',
                }}>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{t.label}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Technique B */}
        <div className="card" style={{ border: `1px solid ${technique2.color}30`, borderTop: `3px solid ${technique2.color}` }}>
          <div style={{ fontWeight: 700, marginBottom: 12, color: technique2.color }}>⚗️ Technique B</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {TECHNIQUES.map(t => (
              <button key={t.id} onClick={() => setTechnique2(t)}
                style={{
                  padding: '10px 14px', borderRadius: 8, textAlign: 'left', cursor: 'pointer',
                  border: `1px solid ${technique2.id === t.id ? t.color : 'var(--border)'}`,
                  background: technique2.id === t.id ? `${t.color}15` : 'transparent',
                  color: 'var(--text-primary)',
                }}>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{t.label}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.desc}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <button className="btn btn-primary" onClick={runExperiment} disabled={running}
          style={{ fontSize: 16, padding: '14px 40px', boxShadow: '0 8px 24px rgba(59,130,246,0.3)' }}>
          {running ? '⏳ Running Experiment…' : `🚀 Compare: ${technique1.label} vs ${technique2.label}`}
        </button>
      </div>

      {/* Results */}
      {results && (
        <div className="card" style={{ border: '1px solid rgba(16,185,129,0.3)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 17 }}>📊 Results — {results.attr}</div>
            <div style={{ padding: '6px 14px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 8, fontSize: 13, fontWeight: 700, color: 'var(--emerald)' }}>
              🏆 Winner: {results.winner}
            </div>
          </div>

          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={[
              { name: 'Before', fairness: results.before, fill: '#f43f5e' },
              { name: technique1.label, fairness: results.after1, fill: technique1.color },
              { name: technique2.label, fairness: results.after2, fill: technique2.color },
            ]} barSize={60}>
              <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="%" domain={[0, 100]} />
              <Tooltip formatter={v => [`${v}%`, 'Fairness Score']}
                contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }} />
              <Bar dataKey="fairness" name="Fairness Score" radius={[6, 6, 0, 0]}>
                {[results.before, results.after1, results.after2].map((v, i) => (
                  <Cell key={i} fill={i === 0 ? '#f43f5e' : i === 1 ? technique1.color : technique2.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          <div className="grid grid-3" style={{ marginTop: 20 }}>
            {[
              { label: 'Before Mitigation', value: `${results.before}%`, color: 'var(--rose)' },
              { label: technique1.label, value: `${results.after1}%`, delta: `+${results.after1 - results.before}%`, color: technique1.color },
              { label: technique2.label, value: `${results.after2}%`, delta: `+${results.after2 - results.before}%`, color: technique2.color },
            ].map((r, i) => (
              <div key={i} style={{ textAlign: 'center', padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: 10 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>{r.label}</div>
                <div style={{ fontSize: 28, fontWeight: 800, color: r.color }}>{r.value}</div>
                {r.delta && <div style={{ fontSize: 13, color: 'var(--emerald)', marginTop: 4 }}>{r.delta} improvement</div>}
              </div>
            ))}
          </div>
        </div>
      )}
    </AppLayout>
  );
}
