'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import { auditStore, LocalAudit } from '@/lib/audit-store';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, Radar, Cell,
  ScatterChart, Scatter, ZAxis, PieChart, Pie,
} from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#f43f5e', '#06b6d4'];

export default function VisualizationsPage() {
  const router = useRouter();
  const [audits, setAudits] = useState<LocalAudit[]>([]);
  const [selected, setSelected] = useState<LocalAudit | null>(null);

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

  if (audits.length === 0) {
    return (
      <AppLayout>
        <div style={{ textAlign: 'center', padding: '80px 20px' }}>
          <div style={{ fontSize: 72, marginBottom: 20 }}>📈</div>
          <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 12 }}>Visualizations</h1>
          <p style={{ color: 'var(--text-muted)', maxWidth: 480, margin: '0 auto 24px', lineHeight: 1.6 }}>
            Upload a CSV to see interactive charts: fairness metrics, group distributions, bias radar, and intersectional heatmaps.
          </p>
          <button className="btn btn-primary" onClick={() => router.push('/upload')}>📂 Upload Dataset</button>
        </div>
      </AppLayout>
    );
  }

  const report = selected?.report;

  // Radar data: one point per sensitive attr
  const radarData = report?.column_stats.map(c => ({
    attribute: c.column,
    fairness: 100 - c.bias_score,
    fullMark: 100,
  })) || [];

  // Fairness metrics table data
  const metricsData = report?.fairness_metrics || [];

  // Group distributions for all attrs
  const allDists = report?.group_distributions || [];

  return (
    <AppLayout>
      <div className="page-header">
        <h1 className="page-title">📈 Visualizations</h1>
        <p className="page-subtitle">Interactive charts from your actual audit data</p>
      </div>

      {/* Audit selector */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 10 }}>Select Audit</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {audits.map(a => (
            <button key={a.id} onClick={() => setSelected(a)}
              className={`btn btn-sm ${selected?.id === a.id ? 'btn-primary' : 'btn-outline'}`}>
              {a.use_case} · {new Date(a.created_at).toLocaleDateString()}
              {a.fairness_score != null && <span style={{ marginLeft: 6, opacity: 0.8 }}>({a.fairness_score}%)</span>}
            </button>
          ))}
        </div>
      </div>

      {report && (
        <>
          {/* Fairness Radar */}
          {radarData.length >= 3 && (
            <div className="grid grid-2" style={{ marginBottom: 20 }}>
              <div className="card">
                <div style={{ fontWeight: 700, marginBottom: 16 }}>🕸 Fairness Radar — All Attributes</div>
                <ResponsiveContainer width="100%" height={260}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="rgba(255,255,255,0.08)" />
                    <PolarAngleAxis dataKey="attribute" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                    <Radar name="Fairness" dataKey="fairness" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.25} />
                    <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }}
                      formatter={v => [`${v}%`, 'Fairness']} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              {/* Bias scores bar */}
              <div className="card">
                <div style={{ fontWeight: 700, marginBottom: 16 }}>📊 Bias Score by Column</div>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={report.column_stats} barSize={32} layout="vertical">
                    <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="%" domain={[0, 100]} />
                    <YAxis type="category" dataKey="column" width={90} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <Tooltip formatter={v => [`${v}%`, 'Bias Score']}
                      contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }} />
                    <Bar dataKey="bias_score">
                      {report.column_stats.map((c, i) => (
                        <Cell key={i} fill={c.bias_score > 30 ? '#f43f5e' : c.bias_score > 10 ? '#f59e0b' : '#10b981'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Group distributions - all attrs */}
          {allDists.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <div className="grid grid-2">
                {allDists.map((dist, di) => (
                  <div key={di} className="card">
                    <div style={{ fontWeight: 700, marginBottom: 16 }}>
                      Group Approval Rates — <span style={{ color: 'var(--blue)' }}>{dist.attribute}</span>
                    </div>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={dist.groups.map(g => ({
                        name: g.name,
                        approval: Math.round((g.approval_rate ?? 0) * 100),
                        count: g.count,
                      }))} barSize={28}>
                        <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                        <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="%" />
                        <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }}
                          formatter={(v, n) => [n === 'approval' ? `${v}%` : v, n === 'approval' ? 'Approval %' : 'Count']} />
                        <Bar dataKey="approval" name="approval">
                          {dist.groups.map((g, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Fairness Metrics Table */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ fontWeight: 700, marginBottom: 16 }}>⚖️ Fairness Metrics</div>
            <div style={{ overflowX: 'auto' }}>
              <table>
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
                  {metricsData.map((m, i) => (
                    <tr key={i}>
                      <td style={{ fontSize: 13 }}>{m.metric}</td>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{m.value.toFixed(4)}</td>
                      <td style={{ fontFamily: 'monospace', color: 'var(--text-muted)' }}>{m.threshold}</td>
                      <td>
                        <span className={`badge ${m.pass ? 'badge-done' : 'badge-failed'}`}>
                          {m.pass ? '✓ Pass' : '✗ Fail'}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${m.severity}`}>{m.severity}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </AppLayout>
  );
}
