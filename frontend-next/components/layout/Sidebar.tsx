'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

const sections = [
  {
    label: 'Main Navigation',
    items: [
      { href: '/dashboard', icon: '🏠', label: 'Dashboard' },
      { href: '/upload', icon: '📂', label: 'Upload Data' },
      { href: '/models', icon: '🤖', label: 'Models & Tests' },
      { href: '/bias-reports', icon: '📊', label: 'Bias Reports' },
      { href: '/fairness-metrics', icon: '⚖️', label: 'Fairness Metrics' },
      { href: '/mitigation', icon: '🛠', label: 'Mitigation Tools' },
    ],
  },
  {
    label: 'Explore & Analyse',
    items: [
      { href: '/data-explorer', icon: '🔍', label: 'Data Explorer' },
      { href: '/visualizations', icon: '📈', label: 'Visualizations' },
      { href: '/experiment-lab', icon: '🧪', label: 'Experiment Lab' },
      { href: '/audit-logs', icon: '📑', label: 'Audit Logs' },
    ],
  },
  {
    label: 'Settings & Support',
    items: [
      { href: '/settings', icon: '⚙️', label: 'Settings' },
      { href: '/privacy', icon: '🔐', label: 'Privacy & Permissions' },
      { href: '/docs', icon: '📘', label: 'Documentation' },
      { href: '/support', icon: '💬', label: 'Help / Support' },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  return (
    <nav className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">F</div>
        <div>
          <div className="sidebar-logo-text">FairSight</div>
          <div className="sidebar-logo-sub">AI 3.0</div>
        </div>
      </div>

      {/* AIF360 Badge */}
      <div style={{ margin: '0 12px 8px', padding: '6px 10px', background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: 10 }}>🔵</span>
        <span style={{ fontSize: 10, color: 'var(--blue)', fontWeight: 600 }}>IBM AIF360 Integrated</span>
      </div>

      {sections.map(section => (
        <div key={section.label}>
          <div className="sidebar-section">{section.label}</div>
          {section.items.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-item ${pathname === item.href || pathname.startsWith(item.href + '/') ? 'active' : ''}`}
            >
              <span style={{ fontSize: '15px', minWidth: 18 }}>{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </div>
      ))}

      <div style={{ marginTop: 'auto', padding: '12px 8px', borderTop: '1px solid var(--border)' }}>
        <button
          onClick={handleLogout}
          className="nav-item"
          style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--rose)' }}
        >
          <span>🚪</span> Sign Out
        </button>
      </div>
    </nav>
  );
}
