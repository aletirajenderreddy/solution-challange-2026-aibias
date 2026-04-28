'use client';
import { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { supabase } from '@/lib/supabase';

type Section = 'api' | 'profile' | 'notifications' | 'defaults' | 'export' | 'danger';

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState<Section>('api');
  const [saved, setSaved] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [backendUrl, setBackendUrl] = useState('');
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifyHighRisk, setNotifyHighRisk] = useState(true);
  const [defaultUseCase, setDefaultUseCase] = useState('Loan Approval');
  const [defaultAttrs, setDefaultAttrs] = useState('gender,caste,age');
  const [exportFormat, setExportFormat] = useState('pdf');
  const [userEmail, setUserEmail] = useState('');
  const [userMeta, setUserMeta] = useState<Record<string, string>>({});

  useEffect(() => {
    // Load from localStorage
    setGeminiKey(localStorage.getItem('fs_gemini_key') || '');
    setBackendUrl(localStorage.getItem('fs_backend_url') || process.env.NEXT_PUBLIC_API_URL || '');
    setNotifyEmail(localStorage.getItem('fs_notify_email') !== 'false');
    setNotifyHighRisk(localStorage.getItem('fs_notify_high_risk') !== 'false');
    setDefaultUseCase(localStorage.getItem('fs_default_use_case') || 'Loan Approval');
    setDefaultAttrs(localStorage.getItem('fs_default_attrs') || 'gender,caste,age');
    setExportFormat(localStorage.getItem('fs_export_format') || 'pdf');
    // Fetch user
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUserEmail(data.user.email || '');
        setUserMeta(data.user.user_metadata as Record<string, string> || {});
      }
    });
  }, []);

  const save = (msg: string, fn: () => void) => {
    fn();
    setSaved(msg);
    setTimeout(() => setSaved(''), 2500);
  };

  const SECTIONS: { id: Section; icon: string; label: string; desc: string }[] = [
    { id: 'api', icon: '🔑', label: 'API Keys', desc: 'Configure API keys' },
    { id: 'profile', icon: '👤', label: 'Profile', desc: 'Your account details' },
    { id: 'notifications', icon: '🔔', label: 'Notifications', desc: 'Email alerts' },
    { id: 'defaults', icon: '📋', label: 'Audit Defaults', desc: 'Default config' },
    { id: 'export', icon: '📤', label: 'Export', desc: 'PDF/Excel settings' },
    { id: 'danger', icon: '🗑', label: 'Danger Zone', desc: 'Clear data' },
  ];

  return (
    <AppLayout>
      <div className="page-header">
        <h1 className="page-title">⚙️ Settings</h1>
        <p className="page-subtitle">Configure your FairSight workspace</p>
      </div>

      {saved && (
        <div className="alert" style={{ marginBottom: 16, background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', color: 'var(--emerald)' }}>
          ✅ {saved}
        </div>
      )}

      <div style={{ display: 'flex', gap: 20 }}>
        {/* Sidebar nav */}
        <div style={{ width: 200, flexShrink: 0 }}>
          {SECTIONS.map(s => (
            <button key={s.id} onClick={() => setActiveSection(s.id)}
              style={{
                width: '100%', textAlign: 'left', padding: '10px 14px', marginBottom: 4,
                borderRadius: 8, background: activeSection === s.id ? 'rgba(59,130,246,0.1)' : 'transparent',
                border: `1px solid ${activeSection === s.id ? 'rgba(59,130,246,0.3)' : 'transparent'}`,
                color: activeSection === s.id ? 'var(--blue)' : 'var(--text-secondary)',
                cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: 8,
              }}>
              <span>{s.icon}</span>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{s.label}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.desc}</div>
              </div>
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex: 1 }}>
          {activeSection === 'api' && (
            <div className="card">
              <h2 style={{ fontWeight: 700, marginBottom: 20 }}>🔑 API Keys</h2>
              <div className="form-group">
                <label className="form-label">Gemini API Key</label>
                <input className="form-input" type="password" value={geminiKey} onChange={e => setGeminiKey(e.target.value)}
                  placeholder="AIza…" />
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                  Used for AI narrative generation. Get one at <a href="https://aistudio.google.com" target="_blank" style={{ color: 'var(--blue)' }}>aistudio.google.com</a>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Backend API URL</label>
                <input className="form-input" value={backendUrl} onChange={e => setBackendUrl(e.target.value)}
                  placeholder="https://fairsight-backend.onrender.com" />
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                  Leave blank to use the default hosted backend
                </div>
              </div>
              <button className="btn btn-primary" onClick={() => save('API keys saved!', () => {
                localStorage.setItem('fs_gemini_key', geminiKey);
                localStorage.setItem('fs_backend_url', backendUrl);
              })}>Save API Settings</button>
            </div>
          )}

          {activeSection === 'profile' && (
            <div className="card">
              <h2 style={{ fontWeight: 700, marginBottom: 20 }}>👤 Profile</h2>
              {userEmail ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24, padding: '16px', background: 'rgba(59,130,246,0.05)', borderRadius: 10 }}>
                    <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 700 }}>
                      {userMeta.full_name?.[0] || userMeta.name?.[0] || userEmail[0]?.toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 16 }}>{userMeta.full_name || userMeta.name || 'User'}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>{userEmail}</div>
                      {userMeta.provider && <div style={{ fontSize: 11, color: 'var(--blue)' }}>Signed in via {userMeta.provider}</div>}
                    </div>
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                    Profile editing is managed through your authentication provider. Contact support to change your email.
                  </div>
                </>
              ) : (
                <div style={{ color: 'var(--text-muted)' }}>Not signed in.</div>
              )}
            </div>
          )}

          {activeSection === 'notifications' && (
            <div className="card">
              <h2 style={{ fontWeight: 700, marginBottom: 20 }}>🔔 Notification Preferences</h2>
              {[
                { id: 'email', label: 'Email on audit complete', desc: 'Receive email when a bias audit finishes', val: notifyEmail, set: setNotifyEmail, key: 'fs_notify_email' },
                { id: 'highrisk', label: 'High-risk alerts', desc: 'Immediate notification when critical bias is detected', val: notifyHighRisk, set: setNotifyHighRisk, key: 'fs_notify_high_risk' },
              ].map(n => (
                <div key={n.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{n.label}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{n.desc}</div>
                  </div>
                  <button onClick={() => {
                    n.set(!n.val);
                    localStorage.setItem(n.key, String(!n.val));
                    setSaved(`${n.label} ${!n.val ? 'enabled' : 'disabled'}`);
                    setTimeout(() => setSaved(''), 2000);
                  }} style={{
                    width: 44, height: 24, borderRadius: 99, cursor: 'pointer', transition: 'all 0.2s',
                    background: n.val ? 'var(--blue)' : 'rgba(255,255,255,0.1)', border: 'none', position: 'relative',
                  }}>
                    <span style={{
                      width: 16, height: 16, borderRadius: '50%', background: '#fff', display: 'block',
                      position: 'absolute', top: 4, transition: 'all 0.2s',
                      left: n.val ? 24 : 4,
                    }} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeSection === 'defaults' && (
            <div className="card">
              <h2 style={{ fontWeight: 700, marginBottom: 20 }}>📋 Audit Defaults</h2>
              <div className="form-group">
                <label className="form-label">Default Use Case</label>
                <select className="form-input" value={defaultUseCase} onChange={e => setDefaultUseCase(e.target.value)}>
                  {['Loan Approval', 'Hiring / Recruitment', 'Insurance Premium', 'Credit Scoring', 'Education Admission'].map(u => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Default Sensitive Attributes <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>(comma-separated)</span></label>
                <input className="form-input" value={defaultAttrs} onChange={e => setDefaultAttrs(e.target.value)}
                  placeholder="gender,caste,age,pincode…" />
              </div>
              <button className="btn btn-primary" onClick={() => save('Defaults saved!', () => {
                localStorage.setItem('fs_default_use_case', defaultUseCase);
                localStorage.setItem('fs_default_attrs', defaultAttrs);
              })}>Save Defaults</button>
            </div>
          )}

          {activeSection === 'export' && (
            <div className="card">
              <h2 style={{ fontWeight: 700, marginBottom: 20 }}>📤 Export Settings</h2>
              <div className="form-group">
                <label className="form-label">Default Export Format</label>
                <div style={{ display: 'flex', gap: 10 }}>
                  {['pdf', 'excel'].map(f => (
                    <button key={f} onClick={() => setExportFormat(f)}
                      className={`btn ${exportFormat === f ? 'btn-primary' : 'btn-outline'}`}
                      style={{ flex: 1 }}>
                      {f === 'pdf' ? '📄 PDF' : '📊 Excel'}
                    </button>
                  ))}
                </div>
              </div>
              <button className="btn btn-primary" onClick={() => save('Export settings saved!', () => {
                localStorage.setItem('fs_export_format', exportFormat);
              })}>Save Export Settings</button>
            </div>
          )}

          {activeSection === 'danger' && (
            <div className="card" style={{ border: '1px solid rgba(244,63,94,0.3)' }}>
              <h2 style={{ fontWeight: 700, marginBottom: 20, color: 'var(--rose)' }}>🗑 Danger Zone</h2>
              <div style={{ padding: '16px', background: 'rgba(244,63,94,0.05)', borderRadius: 10, marginBottom: 16 }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>Clear All Local Audits</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
                  Removes all locally stored audit results. Backend audits are not affected.
                </div>
                <button className="btn btn-danger" onClick={() => {
                  if (confirm('Delete ALL local audit history? This cannot be undone.')) {
                    localStorage.removeItem('fairsight_audits_v3');
                    window.dispatchEvent(new CustomEvent('audit-updated'));
                    setSaved('Local audit history cleared.');
                    setTimeout(() => setSaved(''), 2500);
                  }
                }}>
                  🗑 Clear Local Audit History
                </button>
              </div>
              <div style={{ padding: '16px', background: 'rgba(244,63,94,0.05)', borderRadius: 10 }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>Clear All Settings</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
                  Resets all localStorage settings to defaults.
                </div>
                <button className="btn btn-danger" onClick={() => {
                  if (confirm('Reset all settings? This cannot be undone.')) {
                    ['fs_gemini_key', 'fs_backend_url', 'fs_notify_email', 'fs_notify_high_risk',
                      'fs_default_use_case', 'fs_default_attrs', 'fs_export_format'].forEach(k => localStorage.removeItem(k));
                    setSaved('Settings reset to defaults.');
                    setTimeout(() => setSaved(''), 2500);
                  }
                }}>
                  🔄 Reset All Settings
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
