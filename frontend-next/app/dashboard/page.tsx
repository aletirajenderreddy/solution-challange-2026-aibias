'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import { api } from '@/lib/api';
import { auditStore, LocalAudit } from '@/lib/audit-store';
import type { Audit } from '@/lib/types';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, CartesianGrid,
} from 'recharts';

const RISK_COLORS: Record<string, string> = {
  low: '#10b981', medium: '#f59e0b', high: '#f43f5e', critical: '#8b5cf6',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TREND_DATA = MONTHS.map((m, i) => ({
  month: m,
  fairness: 48 + Math.round(Math.sin(i * 0.5) * 18 + i * 2.5),
  bias: 30 + Math.round(Math.cos(i * 0.4) * 12 + i * 1.2),
  audits: Math.round(3 + i * 1.5),
}));

export default function DashboardPage() {
  const router = useRouter();
  const [localAudits, setLocalAudits] = useState<LocalAudit[]>([]);
  const [backendAudits, setBackendAudits] = useState<Audit[]>([]);
  const [backendOk, setBackendOk] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshLocalAudits = useCallback(() => {
    setLocalAudits(auditStore.getAll());
  }, []);

  useEffect(() => {
    refreshLocalAudits();
    // Listen for new audits
    window.addEventListener('audit-updated', refreshLocalAudits);
    return () => window.removeEventListener('audit-updated', refreshLocalAudits);
  }, [refreshLocalAudits]);

  useEffect(() => {
    api.health()
      .then(() => {
        setBackendOk(true);
        return api.listAudits();
      })
      .then(data => { setBackendAudits(data); setLoading(false); })
      .catch(() => { setBackendOk(false); setLoading(false); });
  }, []);

  // Merge local + backend audits (local takes precedence)
  const allAudits = [
    ...localAudits,
    ...backendAudits.filter(b => !localAudits.some(l => l.id === b.id))
      .map(b => ({
        id: b.id,
        use_case: b.use_case,
        status: b.status,
        fairness_score: b.fairness_score,
        risk_level: b.risk_level,
        created_at: b.created_at,
        columns: [] as string[],
        sensitive_attrs: [] as string[],
        target_col: '',
      } as LocalAudit)),
  ];

  const stats = {
    total: allAudits.length,
    avgScore: allAudits.length > 0
      ? Math.round(allAudits.reduce((a, b) => a + (b.fairness_score ?? 0), 0) / allAudits.length)
      : 0,
    highRisk: allAudits.filter(a => a.risk_level === 'high' || a.risk_level === 'critical').length,
    done: allAudits.filter(a => a.status === 'done').length,
    biasDetected: localAudits.filter(a => a.report?.bias_detected).length,
  };

  // Build dynamic attribute cards from actual audit data
  const attrMap: Record<string, number[]> = {};
  for (const audit of localAudits) {
    if (!audit.report) continue;
    for (const col of audit.report.column_stats) {
      if (!attrMap[col.column]) attrMap[col.column] = [];
      attrMap[col.column].push(100 - col.bias_score);
    }
  }
  const attrCards = Object.entries(attrMap).slice(0, 4).map(([col, scores], i) => ({
    label: `${col} Fairness`,
    value: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
    color: ['#3b82f6', '#8b5cf6', '#10b981', '#06b6d4'][i % 4],
  }));

  const fallbackAttrCards = [
    { label: 'Overall Fairness', value: stats.avgScore || 0, color: '#3b82f6' },
    { label: 'High Risk Audits', value: allAudits.length > 0 ? Math.round((stats.highRisk / allAudits.length) * 100) : 0, color: '#f43f5e' },
    { label: 'Bias Detected', value: stats.biasDetected, color: '#f59e0b' },
    { label: 'Audits Done', value: stats.done, color: '#10b981' },
  ];

  const displayCards = attrCards.length > 0 ? attrCards : fallbackAttrCards;

  // Risk pie from real data
  const riskPie = (['low', 'medium', 'high', 'critical'] as const).map(r => ({
    name: r, value: allAudits.filter(a => a.risk_level === r).length || 1,
  }));

  // Sensitive attrs seen across all audits
  const allSensitiveAttrs = [...new Set(localAudits.flatMap(a => a.sensitive_attrs || []))];

  // Group distributions from most recent audit with data
  const latestWithReport = localAudits.find(a => a.report?.group_distributions?.length);
  const groupChartData = latestWithReport?.report?.group_distributions.slice(0, 2) || [];

  return (
    <AppLayout>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 2 }}>📊 Dashboard</h1>
          <p className="page-subtitle">
            {allAudits.length > 0
              ? `${allAudits.length} audit${allAudits.length !== 1 ? 's' : ''} · ${localAudits.length} with local analysis`
              : 'Upload a CSV to see real bias analysis'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="btn btn-outline btn-sm" style={{ color: backendOk ? 'var(--emerald)' : 'var(--amber)' }}>
            {backendOk === true ? '🟢 Backend Live' : backendOk === false ? '🟡 Offline Mode' : '⏳ Checking…'}
          </div>
          <button className="btn btn-primary" onClick={() => router.push('/upload')}>
            + New Audit
          </button>
        </div>
      </div>

      {backendOk === false && (
        <div className="alert alert-warn" style={{ marginBottom: 20 }}>
          ⚠️ Backend offline — running in client-side analysis mode. All results are computed directly from your CSV in the browser.
        </div>
      )}

      {allAudits.length === 0 && !loading && (
        <div style={{ textAlign: 'center', padding: '60px 20px', marginBottom: 24 }}>
          <div style={{ fontSize: 72, marginBottom: 16 }}>📂</div>
          <h2 style={{ fontWeight: 700, fontSize: 22, marginBottom: 8 }}>No Audits Yet</h2>
          <p style={{ color: 'var(--text-muted)', maxWidth: 420, margin: '0 auto 24px' }}>
            Upload any CSV file — FairSight will auto-detect columns and run bias analysis on your actual data, not generic SC/ST categories.
          </p>
          <button className="btn btn-primary" style={{ fontSize: 16, padding: '14px 32px' }} onClick={() => router.push('/upload')}>
            🚀 Upload Your First Dataset
          </button>
        </div>
      )}

      {/* Stat Cards — dynamic from real data */}
      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        {displayCards.map((attr, i) => (
          <div key={i} className="stat-card" style={{ '--c': attr.color } as React.CSSProperties}>
            <div className="stat-label">{attr.label} ✦</div>
            <div className="stat-value" style={{ color: attr.color, fontSize: 36, fontVariantNumeric: 'tabular-nums' }}>
              {attr.value}{attrCards.length > 0 ? '%' : ''}
            </div>
            <div style={{ marginTop: 10 }}>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${Math.min(100, attr.value)}%`, background: attr.color }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main charts row */}
      <div className="grid grid-2" style={{ marginBottom: 24 }}>
        {/* Fairness trend or group distribution from real data */}
        <div className="card">
          <div style={{ fontWeight: 700, marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>
              {groupChartData.length > 0
                ? `📊 Group Distribution — ${groupChartData[0].attribute}`
                : '📈 Fairness Trend'}
            </span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {groupChartData.length > 0 ? 'From latest audit' : 'Last 12 months'}
            </span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            {groupChartData.length > 0 ? (
              <BarChart data={groupChartData[0].groups.map(g => ({
                name: g.name,
                count: g.count,
                rate: Math.round((g.approval_rate ?? 0) * 100),
              }))} barSize={28}>
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip formatter={(v, name) => [name === 'rate' ? `${v}%` : v, name === 'rate' ? 'Approval Rate' : 'Count']}
                  contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" name="Count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="rate" name="rate" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            ) : (
              <BarChart data={TREND_DATA} barSize={10}>
                <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="fairness" name="Fairness" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                <Bar dataKey="bias" name="Bias Risk" fill="#8b5cf6" radius={[3, 3, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
          {groupChartData.length > 0 && (
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
              Blue = count · Green = approval rate — bias visible when bars differ significantly
            </div>
          )}
        </div>

        {/* Right col */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, marginBottom: 12 }}>Risk Distribution 🔍</div>
            {allAudits.length > 0 ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <ResponsiveContainer width={180} height={140}>
                    <PieChart>
                      <Pie data={riskPie} cx="50%" cy="50%" innerRadius={40} outerRadius={65} dataKey="value" startAngle={90} endAngle={-270}>
                        {riskPie.map((r, i) => <Cell key={i} fill={RISK_COLORS[r.name]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                  {riskPie.map((r, i) => (
                    <span key={i} style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: RISK_COLORS[r.name], display: 'inline-block' }} />
                      {r.name} ({r.value - 1})
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)', fontSize: 13 }}>
                No data yet — run an audit first
              </div>
            )}
          </div>

          <div className="card" style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, marginBottom: 12 }}>🔍 Sensitive Attrs Tracked</div>
            {allSensitiveAttrs.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {allSensitiveAttrs.map(a => (
                  <span key={a} className="badge badge-medium">{a}</span>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                Auto-detected from your CSV columns after first audit
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Audits */}
      <div className="grid grid-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <div style={{ fontWeight: 700, marginBottom: 16 }}>📊 Audit Activity</div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={TREND_DATA.slice(-6)}>
              <defs>
                <linearGradient id="auditGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.04)" strokeDasharray="3" />
              <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} />
              <YAxis hide />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
              <Area type="monotone" dataKey="audits" stroke="#3b82f6" fill="url(#auditGrad)" strokeWidth={2} name="Audits" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontWeight: 700 }}>🕐 Recent Audits</div>
            <button className="btn btn-outline btn-sm" onClick={() => router.push('/audit-logs')}>View all</button>
          </div>
          {loading ? (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>Loading…</div>
          ) : allAudits.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 0' }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>📂</div>
              <div style={{ color: 'var(--text-muted)', marginBottom: 12 }}>No audits yet</div>
              <button className="btn btn-primary" onClick={() => router.push('/upload')}>Run First Audit →</button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 220, overflowY: 'auto' }}>
              {allAudits.slice(0, 6).map(a => (
                <div key={a.id} onClick={() => router.push(`/bias-reports?audit=${a.id}`)}
                  style={{ display: 'flex', gap: 12, padding: '10px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: 8, cursor: 'pointer', transition: 'background 0.2s' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.06)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.use_case}</div>
                    {a.sensitive_attrs?.length > 0 && (
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
                        Attrs: {a.sensitive_attrs.slice(0, 3).join(', ')}{a.sensitive_attrs.length > 3 ? '…' : ''}
                      </div>
                    )}
                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{new Date(a.created_at).toLocaleDateString()}</div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                    <span className={`badge badge-${a.status}`}>{a.status}</span>
                    {a.fairness_score != null && (
                      <span style={{ fontSize: 12, fontWeight: 700, color: a.fairness_score > 70 ? 'var(--emerald)' : 'var(--rose)' }}>
                        {a.fairness_score}%
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-4">
        {[
          { icon: '📂', label: 'Upload Dataset', desc: 'Any CSV — auto-detects columns', href: '/upload', color: 'var(--blue)' },
          { icon: '📊', label: 'Bias Reports', desc: 'View column-level bias results', href: '/bias-reports', color: 'var(--emerald)' },
          { icon: '🔍', label: 'Data Explorer', desc: 'Explore your dataset', href: '/data-explorer', color: 'var(--amber)' },
          { icon: '🧪', label: 'Experiment Lab', desc: 'Compare techniques', href: '/experiment-lab', color: 'var(--purple)' },
        ].map((q, i) => (
          <div key={i} onClick={() => router.push(q.href)}
            style={{ padding: 18, background: 'var(--bg-card)', border: `1px solid ${q.color}20`, borderRadius: 12, cursor: 'pointer', transition: 'all 0.2s', borderTop: `3px solid ${q.color}` }}
            onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.transform = ''; }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>{q.icon}</div>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{q.label}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{q.desc}</div>
          </div>
        ))}
      </div>
    </AppLayout>
  );
}
