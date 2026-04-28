'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { onAuthStateChanged, Auth } from 'firebase/auth';
import { auth as firebaseAuth } from '@/lib/firebase';
import { Sidebar } from '@/components/layout/Sidebar';
import { ChatBot } from '@/components/ChatBot';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{ email?: string } | null>(null);

  useEffect(() => {
    // 1. Guest mode — works without any auth
    try {
      if (typeof window !== 'undefined' && localStorage.getItem('fs_guest_mode') === 'true') {
        setUser({ email: 'guest@fairsight.ai' });
        setLoading(false);
        return;
      }
    } catch { /* ignore */ }

    let resolved = false;

    // 2. Check Firebase auth (fires fast from cached token)
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = onAuthStateChanged(firebaseAuth as Auth, (fbUser) => {
        if (fbUser && !resolved) {
          resolved = true;
          setUser({ email: fbUser.email ?? fbUser.displayName ?? undefined });
          setLoading(false);
        }
      });
    } catch { /* Firebase not configured */ }

    // 3. Check Supabase session (fallback)
    supabase.auth.getSession().then(({ data }) => {
      if (data.session && !resolved) {
        resolved = true;
        setUser(data.session.user);
        setLoading(false);
      } else if (!data.session && !resolved) {
        // Give Firebase 800ms to respond before redirecting
        setTimeout(() => {
          if (!resolved) {
            resolved = true;
            router.replace('/login');
          }
        }, 800);
      }
    });

    return () => { if (unsubscribe) unsubscribe(); };
  }, [router]);

  if (loading) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 32, marginBottom: 16, animation: 'spin 1.5s linear infinite', display: 'inline-block' }}>⬡</div>
          <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>Loading FairSight…</div>
        </div>
      </div>
    );
  }

  const isGuest = user?.email === 'guest@fairsight.ai';
  const displayName = isGuest ? 'Guest' : user?.email ?? 'User';
  const initials = isGuest ? 'G' : (user?.email?.[0]?.toUpperCase() ?? 'U');

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-area">
        <header className="navbar">
          <div style={{ flex: 1 }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {isGuest && (
              <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: 99, background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', color: 'var(--amber)', fontWeight: 700 }}>
                GUEST MODE
              </span>
            )}
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{displayName}</span>
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: isGuest ? 'linear-gradient(135deg,var(--amber),var(--rose))' : 'linear-gradient(135deg,var(--blue),var(--purple))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700 }}>
              {initials}
            </div>
            {isGuest && (
              <button
                onClick={() => {
                  try { localStorage.removeItem('fs_guest_mode'); } catch { /* ignore */ }
                  router.push('/login');
                }}
                style={{ fontSize: 12, padding: '5px 12px', borderRadius: 8, background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)', cursor: 'pointer' }}>
                Sign In
              </button>
            )}
          </div>
        </header>
        <main className="page-content fade-in">{children}</main>
      </div>
      <ChatBot />
    </div>
  );
}
