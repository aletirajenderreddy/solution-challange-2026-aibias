'use client';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { api } from '@/lib/api';

export default function DeploymentPage() {
  const [backendOk, setBackendOk] = useState<boolean | null>(null);

  useEffect(() => {
    api.health().then(() => setBackendOk(true)).catch(() => setBackendOk(false));
  }, []);

  const cicdSteps = [
    { trigger: 'Push to main', jobs: ['Run pytest (backend)', 'Build Next.js', 'Deploy backend → Render', 'Deploy frontend → Vercel'], file: '.github/workflows/deploy.yml' },
  ];

  const deploymentStatus = [
    { service: 'Frontend', url: 'https://fairsight.vercel.app', host: 'Vercel', status: 'live', notes: 'Next.js — auto-deploy on push' },
    { service: 'Backend API', url: process.env.NEXT_PUBLIC_API_URL ?? 'https://fairsight-backend.onrender.com', host: 'Render', status: backendOk === null ? 'checking' : backendOk ? 'live' : 'sleeping', notes: 'FastAPI — free tier spins down after 15min' },
    { service: 'Database', url: 'https://cvkjvxisvubwfirmgovc.supabase.co', host: 'Supabase', status: 'live', notes: 'PostgreSQL + Realtime + Storage' },
  ];

  const beforeAfter = [
    { metric: 'Statistical Parity Diff', before: 0.32, after: 0.08, improvement: 75 },
    { metric: 'Equal Opportunity Diff', before: 0.28, after: 0.06, improvement: 79 },
    { metric: 'Disparate Impact Ratio', before: 0.61, after: 0.87, improvement: 43 },
    { metric: 'Fairness Score', before: 42, after: 84, improvement: 100 },
  ];

  return (
    <AppLayout>
      <div className="page-header">
        <h1 className="page-title">🚀 Deployment</h1>
        <p className="page-subtitle">Live deployment status, CI/CD pipeline, and before vs after mitigation results</p>
      </div>

      {/* Deployment Status */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ fontWeight: 700, marginBottom: 16, fontSize: 16 }}>Live Deployment Status</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {deploymentStatus.map((d, i) => (
            <div key={i} style={{ display: 'flex', gap: 16, alignItems: 'center', padding: '14px 16px', background: 'rgba(255,255,255,0.03)', borderRadius: 10 }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: d.status === 'live' ? 'var(--emerald)' : d.status === 'checking' ? 'var(--amber)' : 'var(--rose)', animation: d.status === 'checking' ? 'pulse 1s infinite' : 'none', flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <span style={{ fontWeight: 700 }}>{d.service}</span>
                  <span className={`badge badge-${d.status === 'live' ? 'pass' : d.status === 'checking' ? 'queued' : 'warning'}`}>{d.status}</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{d.notes}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{d.host}</div>
                <a href={d.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: 'var(--blue)', textDecoration: 'none' }}>{d.url.replace('https://', '')}</a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Before/After Mitigation */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ fontWeight: 700, marginBottom: 16, fontSize: 16 }}>Before vs After Mitigation</div>
        <div style={{ marginBottom: 12 }}>
          <div className="alert alert-info">Sample results from Loan Approval dataset (SMOTE + ThresholdOptimizer applied)</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {beforeAfter.map((b, i) => (
            <div key={i} style={{ padding: '14px 16px', background: 'rgba(255,255,255,0.03)', borderRadius: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, alignItems: 'center' }}>
                <span style={{ fontWeight: 600, fontSize: 14 }}>{b.metric}</span>
                <span style={{ color: 'var(--emerald)', fontWeight: 700, fontSize: 13 }}>↑ {b.improvement}% improvement</span>
              </div>
              <div style={{ display: 'flex', gap: 16, marginBottom: 10 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>BEFORE</div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${Math.min(Math.abs(b.before) * 100, 100)}%`, background: 'var(--rose)' }} />
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--rose)', marginTop: 4 }}>{b.before}</div>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>AFTER</div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${Math.min(Math.abs(b.after) * 100, 100)}%`, background: 'var(--emerald)' }} />
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--emerald)', marginTop: 4 }}>{b.after}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CI/CD */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ fontWeight: 700, marginBottom: 16, fontSize: 16 }}>CI/CD Pipeline (GitHub Actions)</div>
        {cicdSteps.map((s, i) => (
          <div key={i}>
            <div style={{ fontFamily: 'monospace', color: 'var(--blue)', fontSize: 13, marginBottom: 12 }}>{s.file}</div>
            <div style={{ padding: '14px 16px', background: 'rgba(59,130,246,0.06)', borderRadius: 10, border: '1px solid rgba(59,130,246,0.2)' }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>Trigger: {s.trigger}</div>
              {s.jobs.map((j, ji) => (
                <div key={ji} style={{ display: 'flex', gap: 10, padding: '6px 0', fontSize: 13 }}>
                  <span style={{ color: 'var(--emerald)', fontWeight: 700 }}>✓</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{j}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Docker */}
      <div className="card">
        <div style={{ fontWeight: 700, marginBottom: 16, fontSize: 16 }}>Docker Configuration</div>
        <pre style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border)', borderRadius: 10, padding: 20, fontSize: 12, color: 'var(--text-secondary)', overflow: 'auto', lineHeight: 1.6 }}>
{`FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]`}
        </pre>
        <div className="alert alert-info" style={{ marginTop: 16 }}>
          Build: <code>docker build -t fairsight-backend .</code> &nbsp;|&nbsp;
          Run: <code>docker run -p 8000:8000 --env-file .env fairsight-backend</code>
        </div>
      </div>
    </AppLayout>
  );
}
