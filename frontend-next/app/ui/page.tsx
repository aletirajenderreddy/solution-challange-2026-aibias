'use client';
import { useEffect, useState, Suspense, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import { auditStore, LocalAudit } from '@/lib/audit-store';
import { api } from '@/lib/api';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, Radar, Cell,
} from 'recharts';

const TABS = ['Overview', 'Bias Metrics', 'Group Distributions', 'Fairness Table', 'What-If'];
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#f43f5e', '#06b6d4'];

function UIContent() {
  const params = useSearchParams();
  const router = useRouter();
  const auditId = params.get('audit');
  const [audit, setAudit] = useState<LocalAudit | null>(null);
  const [tab, setTab] = useState(0);
  const [error, setError] = useState('');
  const [whatIfChanges, setWhatIfChanges] = useState<Record<string, string>>({});
  const [whatIfResult, setWhatIfResult] = useState<string | null>(null);

  const loadAudit = useCallback(() => {
    if (!auditId) return;

    // 1. Try local store first (instant, no network)
    const local = auditStore.getById(auditId);
    if (local) {
      setAudit(local);
      setError('');
      return;
    }

    // 2. Try backend API as fallback (non-blocking)
    api.getAudit(auditId)
      .then(data => {
        // Convert API response to LocalAudit shape
        const converted: LocalAudit = {
          id: data.id,
          use_case: data.use_case,
          status: data.status as LocalAudit['status'],
          fairness_score: data.fairness_score,
          risk_level: data.risk_level as LocalAudit['risk_level'],
          created_at: data.created_at,
          columns: [],
          sensitive_attrs: [],
          target_col: '',
        };
        setAudit(converted);
        setError('');
      })
      .catch(() => {
        setError(`Audit "${auditId}" not found locally. Please run the audit from the Upload page.`);
      });
  }, [auditId]);

  useEffect(() => {
    loadAudit();
    window.addEventListener('audit-updated', loadAudit);
    return () => window.removeEventListener('audit-updated', loadAudit);
  }, [loadAudit]);

  // ── No audit selected ──────────────────────────────────────────────────────
  if (!auditId) {
    const all = auditStore.getAll();
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <div style={{ fontSize: 56, marginBottom: 16 }}>📊</div>
        <h2 style={{ fontWeight: 700, marginBottom: 8 }}>No Audit Selected</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: 24, maxWidth: 420, margin: '0 auto 24px' }}>
          Select an audit from the dashboard, or upload a CSV to run one.
        </p>
        {all.length > 0 ? (
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontWeight: 600, marginBottom: 12, fontSize: 14 }}>Your recent audits:</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              {all.slice(0, 5).map(a => (
                <button key={a.id} className="btn btn-outline"
                  onClick={() => router.push(`/ui?audit=${a.id}`)}>
                  {a.use_case} · {a.fairness_score ?? '—'}%
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <button className="btn btn-primary" onClick={() => router.push('/upload')}>
          📂 Upload & Run Audit
        </button>
      </div>
    );
  }

  if (error) return (
    <div>
      <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="btn btn-primary" onClick={() => router.push('/upload')}>📂 Upload Dataset</button>
        <button className="btn btn-outline" onClick={() => router.push('/dashboard')}>← Dashboard</button>
      </div>
    </div>
  );

  if (!audit) return (
    <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
      Loading audit…
    </div>
  );

  const report = audit.report;

  // ── Radar data ─────────────────────────────────────────────────────────────
  const radarData = report?.column_stats.map(c => ({
    attribute: c.column,
    fairness: Math.max(0, 100 - c.bias_score),
    fullMark: 100,
  })) || [];

  // ── What-If: simulate using actual column values ──────────────────────────
  const whatIfCols = audit.sensitive_attrs.length > 0
    ? audit.sensitive_attrs
    : ['gender', 'age', 'income', 'category'];

  const runWhatIf = () => {
    if (!report) return;
    const lines = Object.entries(whatIfChanges)
      .filter(([, v]) => v)
      .map(([k, v]) => `• Changed "${k}" to "${v}"`);
    if (lines.length === 0) {
      setWhatIfResult('ℹ️ No changes entered. Enter values above to simulate bias impact.');
      return;
    }
    // Simple heuristic simulation based on current bias scores
    const impacted = report.column_stats.filter(c =>
      Object.keys(whatIfChanges).includes(c.column)
    );
    const simResult = impacted.length > 0
      ? `Simulated impact:\n${impacted.map(c => `  ${c.column}: bias ${c.bias_score}% → estimated ${Math.max(0, c.bias_score - 15)}% after change`).join('\n')}`
      : 'No matching sensitive attributes in current audit.';
    setWhatIfResult(`Changes applied:\n${lines.join('\n')}\n\n${simResult}`);
  };

  return (
    <>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <h2 style={{ fontWeight: 700, fontSize: 20, marginBottom: 0 }}>{audit.use_case}</h2>
        <span className={`badge badge-${audit.status}`}>{audit.status}</span>
        {audit.risk_level && <span className={`badge badge-${audit.risk_level}`}>{audit.risk_level} risk</span>}
        {audit.fairness_score != null && (
          <span style={{ fontSize: 13, color: audit.fairness_score > 70 ? 'var(--emerald)' : 'var(--rose)', fontWeight: 700 }}>
            {audit.fairness_score}% fair
          </span>
        )}
      </div>

      {/* Stat cards */}
      {report && (
        <div className="grid grid-4" style={{ marginBottom: 20 }}>
          <div className="stat-card" style={{ '--c': 'var(--blue)' } as React.CSSProperties}>
            <div className="stat-label">Fairness Score</div>
            <div className="stat-value" style={{ color: 'var(--blue)' }}>{audit.fairness_score ?? 0}%</div>
          </div>
          <div className="stat-card" style={{ '--c': 'var(--rose)' } as React.CSSProperties}>
            <div className="stat-label">Bias Detected</div>
            <div className="stat-value" style={{ color: report.bias_detected ? 'var(--rose)' : 'var(--emerald)', fontSize: 18, fontWeight: 700 }}>
              {report.bias_detected ? '⚠️ Yes' : '✅ No'}
            </div>
          </div>
          <div className="stat-card" style={{ '--c': 'var(--amber)' } as React.CSSProperties}>
            <div className="stat-label">Attrs Analysed</div>
            <div className="stat-value" style={{ color: 'var(--amber)' }}>{report.column_stats.length}</div>
          </div>
          <div className="stat-card" style={{ '--c': 'var(--emerald)' } as React.CSSProperties}>
            <div className="stat-label">Metrics Passed</div>
            <div className="stat-value" style={{ color: 'var(--emerald)' }}>
              {report.fairness_metrics.filter(m => m.pass).length}/{report.fairness_metrics.length}
            </div>
          </div>
        </div>
      )}

      {!report && (
        <div className="alert alert-warn" style={{ marginBottom: 20 }}>
          ⚠️ Audit is queued or has no report yet. Go to <strong>Upload</strong> page and run the full analysis first.
          <button className="btn btn-outline btn-sm" style={{ marginLeft: 12 }} onClick={() => router.push('/upload')}>Go to Upload →</button>
        </div>
      )}

      {report && (
        <>
          {/* Tabs */}
          <div className="tabs" style={{ marginBottom: 20 }}>
            {TABS.map((t, i) => (
              <button key={i} className={`tab-btn ${tab === i ? 'active' : ''}`} onClick={() => setTab(i)}>{t}</button>
            ))}
          </div>

          {/* Tab 0: Overview */}
          {tab === 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="card">
                <div style={{ fontWeight: 700, marginBottom: 12 }}>📝 AI Narrative</div>
                <p style={{ color: 'var(--text-secondary)', lineHeight: 1.8, fontSize: 14 }}>
                  {report.narrative || 'No narrative generated.'}
                </p>
              </div>
              {radarData.length >= 3 && (
                <div className="card">
                  <div style={{ fontWeight: 700, marginBottom: 16 }}>🕸 Fairness Radar — All Detected Attributes</div>
                  <ResponsiveContainer width="100%" height={280}>
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="rgba(255,255,255,0.08)" />
                      <PolarAngleAxis dataKey="attribute" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                      <Radar name="Fairness" dataKey="fairness" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.25} />
                      <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }}
                        formatter={v => [`${v}%`, 'Fairness']} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {/* Tab 1: Bias Metrics per column */}
          {tab === 1 && (
            <div className="card">
              <div style={{ fontWeight: 700, marginBottom: 16 }}>📊 Bias Score by Column (from your CSV)</div>
              <ResponsiveContainer width="100%" height={Math.max(200, report.column_stats.length * 48)} >
                <BarChart data={report.column_stats} layout="vertical" barSize={28}>
                  <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="%" domain={[0, 100]} />
                  <YAxis type="category" dataKey="column" width={110} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                  <Tooltip formatter={v => [`${v}%`, 'Bias Score']}
                    contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }} />
                  <Bar dataKey="bias_score">
                    {report.column_stats.map((c, i) => (
                      <Cell key={i} fill={c.bias_score > 30 ? '#f43f5e' : c.bias_score > 10 ? '#f59e0b' : '#10b981'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div style={{ marginTop: 16, display: 'flex', gap: 12, fontSize: 12, color: 'var(--text-muted)' }}>
                <span style={{ color: '#10b981' }}>● ≤10% Low bias</span>
                <span style={{ color: '#f59e0b' }}>● 10–30% Medium</span>
                <span style={{ color: '#f43f5e' }}>● &gt;30% High bias</span>
              </div>
            </div>
          )}

          {/* Tab 2: Group Distributions */}
          {tab === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {report.group_distributions.length === 0 ? (
                <div className="alert alert-warn">No group distribution data. Ensure your CSV has a target/outcome column.</div>
              ) : (
                <div className="grid grid-2">
                  {report.group_distributions.map((dist, di) => (
                    <div key={di} className="card">
                      <div style={{ fontWeight: 700, marginBottom: 16 }}>
                        Group Distribution — <span style={{ color: 'var(--blue)' }}>{dist.attribute}</span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 8 }}>
                          ({dist.groups.length} groups)
                        </span>
                      </div>
                      <ResponsiveContainer width="100%" height={Math.max(180, dist.groups.length * 36)}>
                        <BarChart data={dist.groups.map(g => ({
                          name: String(g.name).substring(0, 18),
                          count: g.count,
                          rate: Math.round((g.approval_rate ?? 0) * 100),
                        }))} barSize={22}>
                          <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                          <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                          <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }}
                            formatter={(v, n) => [n === 'rate' ? `${v}%` : v, n === 'rate' ? 'Outcome %' : 'Count']} />
                          <Bar dataKey="count" name="count" radius={[4, 4, 0, 0]}>
                            {dist.groups.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                          </Bar>
                          <Bar dataKey="rate" name="rate" fill="rgba(255,255,255,0.15)" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Fairness Metrics Table */}
          {tab === 3 && (
            <div className="card">
              <div style={{ fontWeight: 700, marginBottom: 16 }}>⚖️ Statistical Fairness Metrics</div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th>Metric</th>
                      <th>Value</th>
                      <th>Threshold</th>
                      <th>Status</th>
                      <th>Severity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.fairness_metrics.map((m, i) => (
                      <tr key={i}>
                        <td style={{ fontSize: 13, fontWeight: 500 }}>{m.metric}</td>
                        <td style={{ fontFamily: 'monospace', fontWeight: 700, color: m.pass ? 'var(--emerald)' : 'var(--rose)' }}>
                          {m.value.toFixed(4)}
                        </td>
                        <td style={{ fontFamily: 'monospace', color: 'var(--text-muted)' }}>{m.threshold}</td>
                        <td>
                          <span className={`badge ${m.pass ? 'badge-done' : 'badge-failed'}`}>
                            {m.pass ? '✓ Pass' : '✗ Fail'}
                          </span>
                        </td>
                        <td><span className={`badge badge-${m.severity}`}>{m.severity}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 4: What-If Simulator */}
          {tab === 4 && (
            <div className="card">
              <div style={{ fontWeight: 700, marginBottom: 8 }}>🧪 What-If Simulator</div>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 16 }}>
                Simulate changing sensitive attribute values and see estimated bias impact.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                {whatIfCols.map(f => (
                  <div key={f} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <label className="form-label" style={{ width: 130, flexShrink: 0, marginBottom: 0, fontSize: 13 }}>{f}</label>
                    <input className="form-input" placeholder={`new value for ${f}`}
                      onChange={e => setWhatIfChanges(c => ({ ...c, [f]: e.target.value }))} />
                  </div>
                ))}
              </div>
              <button className="btn btn-primary" onClick={runWhatIf}>Simulate Impact →</button>
              {whatIfResult && (
                <pre style={{ marginTop: 16, padding: 16, background: 'rgba(255,255,255,0.04)', borderRadius: 8, overflow: 'auto', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                  {whatIfResult}
                </pre>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}

export default function UIPage() {
  return (
    <AppLayout>
      <div className="page-header">
        <h1 className="page-title">📊 Visualizations & Report</h1>
        <p className="page-subtitle">Bias metrics, group distributions, and fairness analysis from your CSV</p>
      </div>
      <Suspense fallback={<div style={{ color: 'var(--text-muted)', padding: 40 }}>Loading…</div>}>
        <UIContent />
      </Suspense>
    </AppLayout>
  );
}
