'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import { auditStore, LocalAudit } from '@/lib/audit-store';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend,
} from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#f43f5e', '#06b6d4', '#ec4899', '#14b8a6'];

export default function DataExplorerPage() {
  const router = useRouter();
  const [audits, setAudits] = useState<LocalAudit[]>([]);
  const [selected, setSelected] = useState<LocalAudit | null>(null);
  const [activeAttr, setActiveAttr] = useState<string>('');

  const refresh = useCallback(() => {
    const all = auditStore.getAll();
    setAudits(all);
    if (!selected && all.length > 0) {
      const withReport = all.find(a => a.report);
      if (withReport) {
        setSelected(withReport);
        setActiveAttr(withReport.sensitive_attrs?.[0] || '');
      }
    }
  }, [selected]);

  useEffect(() => {
    refresh();
    window.addEventListener('audit-updated', refresh);
    return () => window.removeEventListener('audit-updated', refresh);
  }, [refresh]);

  const selectAudit = (a: LocalAudit) => {
    setSelected(a);
    setActiveAttr(a.sensitive_attrs?.[0] || '');
  };

  const activeGroupDist = selected?.report?.group_distributions?.find(g => g.attribute === activeAttr);
  const activeColStat = selected?.report?.column_stats?.find(c => c.column === activeAttr);

  if (audits.length === 0) {
    return (
      <AppLayout>
        <div style={{ textAlign: 'center', padding: '80px 20px' }}>
          <div style={{ fontSize: 72, marginBottom: 20 }}>🔍</div>
          <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 12 }}>Data Explorer</h1>
          <p style={{ color: 'var(--text-muted)', maxWidth: 480, margin: '0 auto 24px', lineHeight: 1.6 }}>
            Upload a CSV dataset to explore column distributions, group breakdowns, and bias patterns across your actual data.
          </p>
          <button className="btn btn-primary" onClick={() => router.push('/upload')}>
            📂 Upload Dataset
          </button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="page-header">
        <h1 className="page-title">🔍 Data Explorer</h1>
        <p className="page-subtitle">Explore column distributions and group bias from your uploaded datasets</p>
      </div>

      {/* Audit selector */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 10 }}>Select Audit Dataset</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {audits.filter(a => a.report).map(a => (
            <button key={a.id} onClick={() => selectAudit(a)}
              className={`btn btn-sm ${selected?.id === a.id ? 'btn-primary' : 'btn-outline'}`}>
              {a.use_case} · {new Date(a.created_at).toLocaleDateString()}
            </button>
          ))}
          {audits.filter(a => !a.report).length > 0 && (
            <span style={{ fontSize: 12, color: 'var(--text-muted)', alignSelf: 'center' }}>
              +{audits.filter(a => !a.report).length} audits without local analysis
            </span>
          )}
        </div>
      </div>

      {selected?.report ? (
        <>
          {/* Attribute tabs */}
          {selected.sensitive_attrs?.length > 0 && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
              {selected.sensitive_attrs.map(attr => (
                <button key={attr} onClick={() => setActiveAttr(attr)}
                  className={`btn btn-sm ${activeAttr === attr ? 'btn-primary' : 'btn-outline'}`}>
                  {attr}
                </button>
              ))}
            </div>
          )}

          {/* Column info */}
          {activeColStat && (
            <div className="grid grid-4" style={{ marginBottom: 20 }}>
              {[
                { label: 'Bias Score', value: `${activeColStat.bias_score}%`, color: activeColStat.bias_score > 30 ? 'var(--rose)' : activeColStat.bias_score > 10 ? 'var(--amber)' : 'var(--emerald)' },
                { label: 'Unique Groups', value: activeColStat.unique_values.length.toString(), color: 'var(--blue)' },
                { label: 'Statistical Test', value: activeColStat.stat_test || '—', color: 'var(--purple)' },
                { label: 'P-Value', value: activeColStat.p_value != null ? activeColStat.p_value.toFixed(4) : '—', color: activeColStat.p_value != null && activeColStat.p_value < 0.05 ? 'var(--rose)' : 'var(--emerald)' },
              ].map((s, i) => (
                <div key={i} className="stat-card">
                  <div className="stat-label">{s.label}</div>
                  <div className="stat-value" style={{ color: s.color, fontSize: 28 }}>{s.value}</div>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-2" style={{ marginBottom: 20 }}>
            {/* Group count distribution */}
            {activeGroupDist && (
              <div className="card">
                <div style={{ fontWeight: 700, marginBottom: 16 }}>
                  Group Counts — <span style={{ color: 'var(--blue)' }}>{activeAttr}</span>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={activeGroupDist.groups.map(g => ({ name: g.name, count: g.count }))} barSize={32}>
                    <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }} />
                    <Bar dataKey="count" name="Count">
                      {activeGroupDist.groups.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Approval rate distribution */}
            {activeGroupDist?.groups.some(g => g.approval_rate != null) && (
              <div className="card">
                <div style={{ fontWeight: 700, marginBottom: 16 }}>
                  Approval Rate — <span style={{ color: 'var(--blue)' }}>{activeAttr}</span>
                  <span style={{ marginLeft: 8, fontSize: 11, color: 'var(--rose)', fontWeight: 400 }}>
                    (inequality = bias)
                  </span>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={activeGroupDist.groups.map(g => ({
                    name: g.name,
                    rate: Math.round((g.approval_rate ?? 0) * 100),
                  }))} barSize={32}>
                    <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="%" />
                    <Tooltip formatter={v => [`${v}%`, 'Approval Rate']}
                      contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }} />
                    <Bar dataKey="rate" name="Approval Rate">
                      {activeGroupDist.groups.map((g, i) => (
                        <Cell key={i} fill={(g.approval_rate ?? 0) > 0.5 ? '#10b981' : '#f43f5e'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* All column bias overview */}
          {selected.report.column_stats.length > 0 && (
            <div className="card" style={{ marginBottom: 20 }}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>📊 Bias Score per Column</div>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={selected.report.column_stats} barSize={36} layout="vertical">
                  <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} unit="%" domain={[0, 100]} />
                  <YAxis type="category" dataKey="column" width={100} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <Tooltip formatter={v => [`${v}%`, 'Bias Score']}
                    contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }} />
                  <Bar dataKey="bias_score" name="Bias Score">
                    {selected.report.column_stats.map((c, i) => (
                      <Cell key={i} fill={c.bias_score > 30 ? '#f43f5e' : c.bias_score > 10 ? '#f59e0b' : '#10b981'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Narrative */}
          {selected.report.narrative && (
            <div className="card" style={{ background: 'rgba(59,130,246,0.05)', border: '1px solid rgba(59,130,246,0.2)' }}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>🤖 AI Narrative</div>
              <div style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--text-secondary)' }}>
                {selected.report.narrative}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>⏳</div>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>No local analysis for this audit</div>
          <div style={{ color: 'var(--text-muted)', marginBottom: 16 }}>
            Select an audit that was processed with client-side analysis, or upload a new CSV.
          </div>
          <button className="btn btn-primary" onClick={() => router.push('/upload')}>Upload New Dataset</button>
        </div>
      )}
    </AppLayout>
  );
}
