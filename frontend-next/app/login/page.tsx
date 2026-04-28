'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  Auth,
} from 'firebase/auth';
import { auth as firebaseAuth } from '@/lib/firebase';

const FEATURES = [
  '⚖️ Bias Detection on Any CSV',
  '🔍 Auto-detects Sensitive Columns',
  '🇮🇳 DPDP 2023 Compliant',
  '📊 Statistical Fairness Tests',
  '🛠 Mitigation Comparison Lab',
  '📄 Audit History & Reports',
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [featureIdx, setFeatureIdx] = useState(0);
  const [success, setSuccess] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Rotate features
  useEffect(() => {
    const t = setInterval(() => setFeatureIdx(i => (i + 1) % FEATURES.length), 2200);
    return () => clearInterval(t);
  }, []);

  // Canvas particles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let animId: number;
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    const dots = Array.from({ length: 40 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      r: Math.random() * 2,
    }));
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      dots.forEach(d => {
        d.x += d.vx; d.y += d.vy;
        if (d.x < 0 || d.x > canvas.width) d.vx *= -1;
        if (d.y < 0 || d.y > canvas.height) d.vy *= -1;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(59,130,246,0.3)';
        ctx.fill();
      });
      animId = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(animId);
  }, []);

  // Auth redirect — check both Firebase & Supabase session (skip for guest)
  useEffect(() => {
    // If already a guest, skip auth checks
    try {
      if (typeof window !== 'undefined' && localStorage.getItem('fs_guest_mode') === 'true') {
        router.replace('/dashboard');
        return;
      }
    } catch { /* ignore */ }

    // Check Supabase session
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace('/dashboard');
    });
    // Check Firebase session
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = onAuthStateChanged(firebaseAuth as Auth, user => {
        if (user) router.replace('/dashboard');
      });
    } catch { /* Firebase may not be initialized */ }
    return () => { if (unsubscribe) unsubscribe(); };
  }, [router]);

  // Google login — try Supabase OAuth first (new project), then Firebase
  const handleGoogle = async () => {
    setError(''); setGoogleLoading(true);

    // Try Supabase Google OAuth first (redirects to /dashboard on success)
    try {
      const { error: err } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/dashboard` },
      });
      if (!err) return; // Will redirect automatically
      throw err;
    } catch (supErr: unknown) {
      const supMsg = supErr instanceof Error ? supErr.message : String(supErr);
      // Only try Firebase if Supabase Google OAuth isn't configured
      if (!supMsg.includes('provider is not enabled') && !supMsg.includes('unsupported_provider')) {
        setError(supMsg || 'Google sign-in failed.');
        setGoogleLoading(false);
        return;
      }
    }

    // Fallback: Firebase Google OAuth
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(firebaseAuth as Auth, provider);
      router.push('/dashboard');
      return;
    } catch (fbErr: unknown) {
      const msg = fbErr instanceof Error ? fbErr.message : '';
      if (msg.includes('popup-closed') || msg.includes('cancelled')) {
        setError('Sign-in cancelled.');
      } else if (msg.includes('configuration-not-found') || msg.includes('auth/')) {
        setError(
          'Google OAuth not enabled yet. To fix: enable Google provider in your Supabase Dashboard → Authentication → Providers → Google. Or use email/password or Guest mode below.'
        );
      } else {
        setError('Google sign-in failed. Use email/password or Guest mode.');
      }
    }
    setGoogleLoading(false);
  };

  // Email/password — Supabase primary (correct project), Firebase fallback
  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError(''); setSuccess('');
    try {
      if (mode === 'login') {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) {
          // Supabase failed — try Firebase
          await signInWithEmailAndPassword(firebaseAuth as Auth, email, password);
        }
        router.push('/dashboard');
      } else {
        const { error: err } = await supabase.auth.signUp({ email, password });
        if (err) {
          await createUserWithEmailAndPassword(firebaseAuth as Auth, email, password);
          router.push('/dashboard');
          return;
        }
        setSuccess('✅ Account created! Check your email to verify, then sign in.');
        setMode('login');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed';
      if (msg.includes('Invalid login credentials') || msg.includes('INVALID_PASSWORD')) {
        setError('Incorrect email or password. Try again or use Guest mode.');
      } else if (msg.includes('Email not confirmed')) {
        setError('Please verify your email first. Check your inbox.');
      } else if (msg.includes('already registered') || msg.includes('already in use')) {
        setError('This email is already registered. Try signing in instead.');
      } else {
        setError(msg.replace('Firebase: ', '').replace('AuthApiError: ', ''));
      }
    }
    setLoading(false);
  };

  // Guest access — completely local, no auth, works offline
  const handleGuest = () => {
    try { localStorage.setItem('fs_guest_mode', 'true'); } catch { /* ignore */ }
    router.push('/dashboard');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: '#050a15', fontFamily: "'Inter',system-ui,sans-serif", color: '#f1f5f9', position: 'relative', overflow: 'hidden' }}>
      {/* Left panel */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column', padding: '60px 56px',
        position: 'relative', overflow: 'hidden',
        background: 'linear-gradient(135deg, #050a15 0%, #0d1628 100%)',
      }}>
        <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: -100, left: -100, width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle,rgba(59,130,246,0.15),transparent 70%)', animation: 'blobFloat 8s ease-in-out infinite', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: -100, right: -100, width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle,rgba(139,92,246,0.12),transparent 70%)', animation: 'blobFloat 10s ease-in-out infinite reverse', pointerEvents: 'none' }} />

        {/* Logo */}
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', gap: 12, marginBottom: 'auto' }}>
          <div style={{ width: 44, height: 44, borderRadius: 13, background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 22, boxShadow: '0 8px 24px rgba(59,130,246,0.4)' }}>F</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 17 }}>FairSight AI 3.0</div>
            <div style={{ fontSize: 11, color: '#475569' }}>Algorithmic Fairness Platform</div>
          </div>
        </div>

        {/* Main copy */}
        <div style={{ position: 'relative', zIndex: 2, margin: 'auto 0' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 99, background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', fontSize: 11, color: '#6ee7b7', fontWeight: 700, marginBottom: 24 }}>
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#10b981', display: 'inline-block', boxShadow: '0 0 6px #10b981' }} />
            WORKS WITH ANY CSV — AUTO-DETECTS BIAS
          </div>
          <h1 style={{ fontSize: 48, fontWeight: 900, lineHeight: 1.1, letterSpacing: '-0.04em', marginBottom: 20, background: 'linear-gradient(135deg,#fff 0%,#8b5cf6 60%,#3b82f6 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Make AI<br />Fair for<br />Everyone
          </h1>
          <p style={{ color: '#64748b', fontSize: 15, lineHeight: 1.7, maxWidth: 380, marginBottom: 40 }}>
            Upload any CSV dataset. FairSight auto-detects sensitive columns and runs statistical bias analysis — no hardcoded groups, works on your actual data.
          </p>
          <div style={{ height: 40, overflow: 'hidden', marginBottom: 32, position: 'relative' }}>
            {FEATURES.map((f, i) => (
              <div key={i} style={{
                fontSize: 15, fontWeight: 600, color: '#3b82f6',
                opacity: i === featureIdx ? 1 : 0,
                transform: i === featureIdx ? 'translateY(0)' : 'translateY(20px)',
                transition: 'all 0.5s ease', position: 'absolute',
              }}>
                {f}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {['DPDP 2023', 'GDPR', 'EU AI Act', 'AIF360'].map((b, i) => (
              <span key={i} style={{ padding: '4px 12px', borderRadius: 6, background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', fontSize: 11, fontWeight: 700, color: '#93c5fd' }}>{b}</span>
            ))}
          </div>
        </div>

        <div style={{ position: 'relative', zIndex: 2, marginTop: 'auto', paddingTop: 40, borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          <p style={{ fontSize: 13, color: '#334155', fontStyle: 'italic', lineHeight: 1.6 }}>
            "Fair algorithms create fair societies — FairSight AI makes this achievable for every startup and enterprise."
          </p>
        </div>
      </div>

      {/* Right panel — login form */}
      <div style={{ width: 480, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 40px', background: 'rgba(10,15,28,0.97)', borderLeft: '1px solid rgba(255,255,255,0.04)', position: 'relative' }}>
        <div style={{ position: 'absolute', top: '30%', left: '50%', transform: 'translate(-50%,-50%)', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle,rgba(59,130,246,0.08),transparent 70%)', pointerEvents: 'none' }} />

        <div style={{ width: '100%', maxWidth: 380, position: 'relative', zIndex: 1 }}>
          <div style={{ marginBottom: 32, textAlign: 'center' }}>
            <h2 style={{ fontSize: 26, fontWeight: 800, marginBottom: 8, letterSpacing: '-0.03em' }}>
              {mode === 'login' ? 'Welcome back 👋' : 'Create account'}
            </h2>
            <p style={{ color: '#475569', fontSize: 14 }}>
              {mode === 'login' ? 'Sign in to your FairSight workspace' : 'Start auditing AI bias today'}
            </p>
          </div>

          {error && (
            <div style={{ padding: '12px 16px', borderRadius: 10, background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.25)', color: '#fda4af', fontSize: 13, marginBottom: 20, lineHeight: 1.5 }}>
              ⚠️ {error}
            </div>
          )}
          {success && (
            <div style={{ padding: '12px 16px', borderRadius: 10, background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', color: '#6ee7b7', fontSize: 13, marginBottom: 20 }}>
              ✅ {success}
            </div>
          )}

          {/* Google */}
          <button onClick={handleGoogle} disabled={googleLoading}
            style={{ width: '100%', padding: '13px 20px', borderRadius: 11, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)', color: '#f1f5f9', cursor: 'pointer', fontSize: 14, fontWeight: 600, marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, transition: 'all 0.2s', opacity: googleLoading ? 0.7 : 1 }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.08)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.05)'; }}>
            {googleLoading ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite', display: 'inline-block' }} />
                Signing in…
              </span>
            ) : (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Continue with Google
              </>
            )}
          </button>

          {/* Guest access */}
          <button onClick={handleGuest}
            style={{ width: '100%', padding: '11px 20px', borderRadius: 11, background: 'transparent', border: '1px dashed rgba(255,255,255,0.12)', color: '#64748b', cursor: 'pointer', fontSize: 13, fontWeight: 600, marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'all 0.2s' }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.25)'; (e.currentTarget as HTMLButtonElement).style.color = '#94a3b8'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.12)'; (e.currentTarget as HTMLButtonElement).style.color = '#64748b'; }}>
            👤 Try as Guest (no account needed)
          </button>

          {/* Divider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
            <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.06)' }} />
            <span style={{ fontSize: 12, color: '#334155' }}>or with email</span>
            <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.06)' }} />
          </div>

          <form onSubmit={handleEmail}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@org.com"
                style={{ width: '100%', padding: '12px 16px', borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#f1f5f9', fontSize: 14, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }}
                onFocus={e => { e.target.style.borderColor = 'rgba(59,130,246,0.5)'; e.target.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.1)'; }}
                onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.08)'; e.target.style.boxShadow = ''; }} />
            </div>
            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••"
                style={{ width: '100%', padding: '12px 16px', borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#f1f5f9', fontSize: 14, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }}
                onFocus={e => { e.target.style.borderColor = 'rgba(59,130,246,0.5)'; e.target.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.1)'; }}
                onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.08)'; e.target.style.boxShadow = ''; }} />
            </div>
            <button type="submit" disabled={loading}
              style={{ width: '100%', padding: '14px', borderRadius: 11, background: loading ? 'rgba(59,130,246,0.5)' : 'linear-gradient(135deg,#3b82f6,#6366f1)', border: 'none', color: '#fff', fontSize: 15, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', boxShadow: loading ? 'none' : '0 8px 24px rgba(59,130,246,0.35)' }}>
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <span style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite', display: 'inline-block' }} />
                  Please wait…
                </span>
              ) : mode === 'login' ? '→ Sign In' : '→ Create Account'}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: '#334155' }}>
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button onClick={() => { setMode(m => m === 'login' ? 'signup' : 'login'); setError(''); setSuccess(''); }}
              style={{ background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', fontWeight: 700, fontSize: 13, padding: 0 }}>
              {mode === 'login' ? 'Sign up free →' : '← Sign in'}
            </button>
          </p>

          <div style={{ marginTop: 24, padding: '12px 16px', borderRadius: 10, background: 'rgba(59,130,246,0.05)', border: '1px solid rgba(59,130,246,0.1)', textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: '#334155', lineHeight: 1.7 }}>
              🔒 DPDP 2023 compliant · GDPR ready · EU AI Act aligned<br />
              Your data is encrypted and never shared
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes blobFloat {
          0%,100% { transform: translateY(0) scale(1); }
          50% { transform: translateY(-30px) scale(1.05); }
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 768px) {
          div[style*="flex: 1"] { display: none !important; }
        }
      `}</style>
    </div>
  );
}
