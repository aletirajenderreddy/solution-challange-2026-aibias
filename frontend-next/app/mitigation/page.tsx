'use client';
import AppLayout from '@/components/layout/AppLayout';
import Link from 'next/link';

function StubPage({ icon, title, desc, links }: { icon: string; title: string; desc: string; links?: { label: string; href: string }[] }) {
  return (
    <AppLayout>
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <div style={{ fontSize: 64, marginBottom: 20 }}>{icon}</div>
        <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 12 }}>{title}</h1>
        <p style={{ color: 'var(--text-muted)', maxWidth: 500, margin: '0 auto 24px', lineHeight: 1.6 }}>{desc}</p>
        {links && (
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            {links.map(l => (
              <Link key={l.href} href={l.href} className="btn btn-primary">{l.label}</Link>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

export default function MitigationPage() {
  return (
    <StubPage
      icon="🛠"
      title="Mitigation Tools"
      desc="Apply bias mitigation techniques including SMOTE resampling, ExponentiatedGradient (in-processing), and ThresholdOptimizer (post-processing). Run an audit first to access mitigation for a specific dataset."
      links={[
        { label: '📂 Upload Dataset', href: '/upload' },
        { label: '📑 View Audit Logs', href: '/audit-logs' },
        { label: '📘 Learn About Mitigation', href: '/ml' },
      ]}
    />
  );
}
