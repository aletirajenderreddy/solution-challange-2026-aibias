'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import { api } from '@/lib/api';
import { auditStore, LocalAudit } from '@/lib/audit-store';
import type { Audit } from '@/lib/types';

type MergedAudit = LocalAudit & { source: 'local' | 'backend' };

export default function AuditLogsPage() {
  const router = useRouter();
  const [audits, setAudits] = useState<MergedAudit[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const refresh = useCallback(() => {
    const local = auditStore.getAll().map(a => ({ ...a, source: 'local' as const }));

    api.listAudits()
      .then((backend: Audit[]) => {
        const backendMapped: MergedAudit[] = backend
          .filter(b => !local.some(l => l.id === b.id))
          .map(b => ({
            id: b.id,
            use_case: b.use_case,
            status: b.status,
            fairness_score: b.fairness_score,
            risk_level: b.risk_level,
            created_at: b.created_at,
            columns: [],
            sensitive_attrs: [],
            target_col: '',
            source: 'backend' as const,
          }));
        setAudits([...local, ...backendMapped]);
        setLoading(false);
      })
      .catch(() => {
        setAudits(local);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener('audit-updated', refresh);
    return () => window.removeEventListener('audit-updated', refresh);
  }, [refresh]);

  const filtered = audits.filter(a => {
    const matchSearch = a.use_case.toLowerCase().includes(search.toLowerCase()) || a.id.includes(search);
    const matchFilter = filter === 'all' || a.status === filter || a.risk_level === filter;
    return matchSearch && matchFilter;
  });

  const handleDelete = (id: string) => {
    if (!confirm('Delete this audit?')) return;
    auditStore.delete(id);
    api.deleteAudit(id).catch(() => {});
    setAudits(prev => prev.filter(a => a.id !== id));
  };

  return (
    <AppLayout>
      <div className="page-header">
        <h1 className="page-title">📑 Audit Logs</h1>
        <p className="page-subtitle">Complete history of all bias audits — local + backend</p>
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <input className="form-input" style={{ flex: 1, minWidth: 200 }}
          placeholder="Search by use case or audit ID…" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="form-input" style={{ width: 160 }} value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="done">Done</option>
          <option value="running">Running</option>
          <option value="failed">Failed</option>
          <option value="low">Low Risk</option>
          <option value="medium">Medium Risk</option>
          <option value="high">High Risk</option>
          <option value="critical">Critical</option>
        </select>
        <button className="btn btn-primary" onClick={() => router.push('/upload')}>+ New Audit</button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Loading audit history…</div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📑</div>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>
            {audits.length === 0 ? 'No audits yet' : 'No results match your filter'}
          </div>
          <div style={{ color: 'var(--text-muted)', marginBottom: 20 }}>
            {audits.length === 0 ? 'Upload a CSV to run your first bias audit.' : 'Try adjusting your search or filter.'}
          </div>
          {audits.length === 0 && (
            <button className="btn btn-primary" onClick={() => router.push('/upload')}>Run First Audit →</button>
          )}
        </div>
      ) : (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Use Case</th>
                <th>Attributes</th>
                <th>Status</th>
                <th>Risk</th>
                <th>Fairness Score</th>
                <th>Source</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(a => (
                <tr key={a.id}>
                  <td>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{a.use_case}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'monospace' }}>{a.id.slice(0, 10)}…</div>
                  </td>
                  <td>
                    {a.sensitive_attrs?.length > 0 ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                        {a.sensitive_attrs.slice(0, 3).map(attr => (
                          <span key={attr} className="badge badge-medium" style={{ fontSize: 10 }}>{attr}</span>
                        ))}
                        {a.sensitive_attrs.length > 3 && (
                          <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>+{a.sensitive_attrs.length - 3}</span>
                        )}
                      </div>
                    ) : '—'}
                  </td>
                  <td><span className={`badge badge-${a.status}`}>{a.status}</span></td>
                  <td>{a.risk_level ? <span className={`badge badge-${a.risk_level}`}>{a.risk_level}</span> : '—'}</td>
                  <td>
                    {a.fairness_score != null ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="progress-bar" style={{ width: 60 }}>
                          <div className="progress-fill" style={{
                            width: `${a.fairness_score}%`,
                            background: a.fairness_score > 70 ? 'var(--emerald)' : a.fairness_score > 50 ? 'var(--amber)' : 'var(--rose)',
                          }} />
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 700 }}>{a.fairness_score}%</span>
                      </div>
                    ) : '—'}
                  </td>
                  <td>
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, background: a.source === 'local' ? 'rgba(59,130,246,0.1)' : 'rgba(16,185,129,0.1)', color: a.source === 'local' ? 'var(--blue)' : 'var(--emerald)' }}>
                      {a.source === 'local' ? '💻 Local' : '☁️ Cloud'}
                    </span>
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {new Date(a.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-outline btn-sm" onClick={() => router.push(`/bias-reports?audit=${a.id}`)}>View</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(a.id)}>🗑</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AppLayout>
  );
}
