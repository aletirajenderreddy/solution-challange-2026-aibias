'use client';
import AppLayout from '@/components/layout/AppLayout';
export default function PrivacyPage() {
  return (
    <AppLayout>
      <div className="page-header">
        <h1 className="page-title">🔐 Privacy & Permissions</h1>
        <p className="page-subtitle">Data handling, access controls, and compliance settings</p>
      </div>
      <div className="grid grid-2">
        {[
          { title: 'DPDP Act 2023 Compliance', status: 'Configured', icon: '🇮🇳', color: 'var(--emerald)' },
          { title: 'GDPR Controls', status: 'Active', icon: '🇪🇺', color: 'var(--blue)' },
          { title: 'Data Retention Policy', status: '90 days', icon: '🗃️', color: 'var(--amber)' },
          { title: 'Access Audit Log', status: 'Available', icon: '📋', color: 'var(--purple)' },
          { title: 'Data Anonymization', status: 'On by default', icon: '🎭', color: 'var(--cyan)' },
          { title: 'Export Controls', status: 'Org-level', icon: '📤', color: 'var(--text-muted)' },
        ].map((s, i) => (
          <div key={i} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span style={{ fontSize: 24 }}>{s.icon}</span>
              <div style={{ fontWeight: 600 }}>{s.title}</div>
            </div>
            <span style={{ fontSize: 12, padding: '3px 10px', borderRadius: 99, background: `${s.color}20`, color: s.color }}>{s.status}</span>
          </div>
        ))}
      </div>
    </AppLayout>
  );
}
