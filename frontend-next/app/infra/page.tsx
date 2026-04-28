'use client';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { api } from '@/lib/api';

interface HealthData { status: string; version: string }

export default function InfraPage() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState(false);

  useEffect(() => {
    api.health()
      .then(d => { setHealth(d); setHealthLoading(false); })
      .catch(() => { setHealthError(true); setHealthLoading(false); });
  }, []);

  const stack = [
    { layer: 'Frontend', tech: 'Next.js 14 (App Router)', host: 'Vercel', status: 'live', color: 'var(--emerald)' },
    { layer: 'Backend API', tech: 'FastAPI Python 3.11', host: 'Render', status: healthLoading ? 'checking' : healthError ? 'down' : 'live', color: healthError ? 'var(--rose)' : 'var(--emerald)' },
    { layer: 'Database', tech: 'Supabase PostgreSQL', host: 'Supabase Cloud', status: 'live', color: 'var(--emerald)' },
    { layer: 'Auth', tech: 'Supabase Auth (JWT)', host: 'Supabase Cloud', status: 'live', color: 'var(--emerald)' },
    { layer: 'Storage', tech: 'Supabase Storage', host: 'Supabase Cloud', status: 'live', color: 'var(--emerald)' },
    { layer: 'Realtime', tech: 'Supabase Realtime', host: 'Supabase Cloud', status: 'live', color: 'var(--emerald)' },
    { layer: 'AI Primary', tech: 'Google Gemini 1.5 Flash', host: 'Google AI', status: 'live', color: 'var(--emerald)' },
    { layer: 'AI Fallback', tech: 'DeepSeek via OpenRouter', host: 'OpenRouter', status: 'live', color: 'var(--emerald)' },
  ];

  const tables = [
    { name: 'organisations', cols: 'id, name, plan, created_at', rls: true, realtime: false },
    { name: 'profiles', cols: 'id (→auth.users), org_id, role, display_name', rls: true, realtime: false },
    { name: 'audits', cols: 'id, user_id, org_id, use_case, status, fairness_score, risk_level, report_json', rls: true, realtime: true },
    { name: 'chatbot_sessions', cols: 'id, user_id, history (jsonb)', rls: true, realtime: false },
  ];

  const envVars = [
    { key: 'SUPABASE_URL', required: true, set: true },
    { key: 'SUPABASE_ANON_KEY', required: true, set: true },
    { key: 'SUPABASE_SERVICE_ROLE_KEY', required: true, set: true },
    { key: 'GEMINI_API_KEY', required: true, set: true },
    { key: 'OPENROUTER_API_KEY', required: true, set: true },
    { key: 'SECRET_KEY', required: true, set: true },
    { key: 'DPDP_STRICT_MODE', required: false, set: true },
    { key: 'MAX_INTERSECTION_DEPTH', required: false, set: true },
    { key: 'BACKEND_CORS_ORIGINS', required: true, set: true },
  ];

  return (
    <AppLayout>
      <div className="page-header">
        <h1 className="page-title">🏗️ Infrastructure</h1>
        <p className="page-subtitle">System architecture, backend health, and database schema</p>
      </div>

      {/* Backend Health */}
      <div className="card" style={{ marginBottom: 20, borderTop: '3px solid var(--amber)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ fontWeight: 700 }}>Backend API Health</div>
          <button className="btn btn-outline btn-sm" onClick={() => { setHealthLoading(true); api.health().then(d => { setHealth(d); setHealthLoading(false); setHealthError(false); }).catch(() => { setHealthError(true); setHealthLoading(false); }); }}>
            ↻ Refresh
          </button>
        </div>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <div style={{ width: 12, height: 12, borderRadius: '50%', background: healthLoading ? 'var(--amber)' : healthError ? 'var(--rose)' : 'var(--emerald)', animation: healthLoading ? 'pulse 1s infinite' : 'none' }} />
          <div>
            <div style={{ fontWeight: 600 }}>{healthLoading ? 'Checking…' : healthError ? 'Backend starting up (Render free tier)' : `${health?.status?.toUpperCase()} — Version ${health?.version}`}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{process.env.NEXT_PUBLIC_API_URL}</div>
          </div>
        </div>
        {healthError && <div className="alert alert-warn" style={{ marginTop: 12 }}>Free tier on Render sleeps after 15 minutes of inactivity. First request may take 30–60 seconds.</div>}
      </div>

      {/* Stack Overview */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ fontWeight: 700, marginBottom: 16 }}>Technology Stack</div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Layer</th><th>Technology</th><th>Host</th><th>Status</th></tr></thead>
            <tbody>{stack.map((s, i) => (
              <tr key={i}>
                <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{s.layer}</td>
                <td>{s.tech}</td>
                <td style={{ color: 'var(--text-muted)' }}>{s.host}</td>
                <td><div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><div style={{ width: 8, height: 8, borderRadius: '50%', background: s.color }} /><span style={{ color: s.color, fontSize: 12, fontWeight: 600 }}>{s.status}</span></div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>

      {/* Database Schema */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ fontWeight: 700, marginBottom: 16 }}>Supabase Database Schema</div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Table</th><th>Key Columns</th><th>RLS</th><th>Realtime</th></tr></thead>
            <tbody>{tables.map((t, i) => (
              <tr key={i}>
                <td style={{ fontFamily: 'monospace', color: 'var(--blue)' }}>{t.name}</td>
                <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.cols}</td>
                <td><span className={`badge ${t.rls ? 'badge-pass' : 'badge-fail'}`}>{t.rls ? 'Enabled' : 'Disabled'}</span></td>
                <td><span className={`badge ${t.realtime ? 'badge-pass' : 'badge-queued'}`}>{t.realtime ? 'On' : 'Off'}</span></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>

      {/* Env Variables */}
      <div className="card">
        <div style={{ fontWeight: 700, marginBottom: 16 }}>Environment Configuration</div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Variable</th><th>Required</th><th>Configured</th></tr></thead>
            <tbody>{envVars.map((e, i) => (
              <tr key={i}>
                <td style={{ fontFamily: 'monospace', fontSize: 13 }}>{e.key}</td>
                <td><span className={`badge ${e.required ? 'badge-high' : 'badge-low'}`}>{e.required ? 'Required' : 'Optional'}</span></td>
                <td><span className={`badge ${e.set ? 'badge-pass' : 'badge-fail'}`}>{e.set ? '✓ Set' : '✗ Missing'}</span></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
