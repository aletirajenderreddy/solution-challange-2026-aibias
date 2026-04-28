'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

const FEATURES = [
  { icon: '⚖️', title: 'Bias Detection', desc: 'Detect gender, caste, religion & age bias with IBM AIF360' },
  { icon: '🔍', title: 'Proxy Analysis', desc: 'Unmask hidden proxies like pincode → caste correlations' },
  { icon: '📊', title: 'Fairness Metrics', desc: 'SPD, EOD, DI — all computed with statistical rigor' },
  { icon: '🛠', title: 'Auto Mitigation', desc: 'One-click bias correction with reweighting & SMOTE' },
  { icon: '🇮🇳', title: 'India-First', desc: 'DPDP 2023 compliant, tuned for Indian demographic groups' },
  { icon: '📄', title: 'Audit Reports', desc: 'Generate PDF audit trails for regulators & stakeholders' },
];

const STATS = [
  { val: '10-Step', label: 'AI Pipeline' },
  { val: '70+', label: 'Fairness Metrics' },
  { val: 'DPDP', label: 'Compliant' },
  { val: 'AIF360', label: 'Powered' },
];

export default function LandingPage() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);
  const [counter, setCounter] = useState(0);

  // Particle canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let animId: number;
    const particles: { x: number; y: number; vx: number; vy: number; r: number; alpha: number; color: string }[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const colors = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981'];
    for (let i = 0; i < 80; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r: Math.random() * 2 + 0.5,
        alpha: Math.random() * 0.5 + 0.1,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
      });
      // Draw connections
      ctx.globalAlpha = 0.06;
      particles.forEach((a, i) => {
        particles.slice(i + 1).forEach(b => {
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 120) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = '#3b82f6';
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        });
      });
      ctx.globalAlpha = 1;
      animId = requestAnimationFrame(draw);
    };
    draw();
    setVisible(true);

    return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', resize); };
  }, []);

  // Counter animation
  useEffect(() => {
    const t = setInterval(() => setCounter(c => c < 100 ? c + 2 : 100), 20);
    return () => clearInterval(t);
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: '#050a15', color: '#f1f5f9', position: 'relative', overflow: 'hidden' }}>
      {/* Particle canvas */}
      <canvas ref={canvasRef} style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }} />

      {/* Background blobs */}
      <div style={{ position: 'fixed', top: -200, left: -200, width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(59,130,246,0.12), transparent 70%)', pointerEvents: 'none', zIndex: 0 }} />
      <div style={{ position: 'fixed', bottom: -200, right: -100, width: 700, height: 700, borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,92,246,0.1), transparent 70%)', pointerEvents: 'none', zIndex: 0 }} />

      {/* Navbar */}
      <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 40px', height: 64, background: 'rgba(5,10,21,0.85)', backdropFilter: 'blur(16px)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 18 }}>F</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: '-0.02em' }}>FairSight AI</div>
            <div style={{ fontSize: 10, color: '#475569' }}>v3.0 · India-First</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={() => router.push('/login')} style={{ padding: '8px 20px', borderRadius: 8, background: 'transparent', border: '1px solid rgba(59,130,246,0.4)', color: '#93c5fd', cursor: 'pointer', fontSize: 13, fontWeight: 600, transition: 'all 0.2s' }}
            onMouseEnter={e => { (e.target as HTMLButtonElement).style.background = 'rgba(59,130,246,0.1)'; }}
            onMouseLeave={e => { (e.target as HTMLButtonElement).style.background = 'transparent'; }}>
            Sign In
          </button>
          <button onClick={() => router.push('/login')} style={{ padding: '8px 20px', borderRadius: 8, background: 'linear-gradient(135deg,#3b82f6,#6366f1)', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600, boxShadow: '0 4px 14px rgba(59,130,246,0.35)', transition: 'all 0.2s' }}
            onMouseEnter={e => { (e.target as HTMLButtonElement).style.transform = 'translateY(-1px)'; }}
            onMouseLeave={e => { (e.target as HTMLButtonElement).style.transform = ''; }}>
            Get Started →
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ position: 'relative', zIndex: 1, minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '80px 32px 60px' }}>
        {/* Badge */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 16px', borderRadius: 99, background: 'rgba(59,130,246,0.12)', border: '1px solid rgba(59,130,246,0.25)', marginBottom: 32, fontSize: 12, color: '#93c5fd', fontWeight: 600, opacity: visible ? 1 : 0, transition: 'opacity 0.8s ease' }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', display: 'inline-block', boxShadow: '0 0 8px #10b981' }} />
          🇮🇳 Built for India · DPDP 2023 Compliant · Powered by IBM AIF360
        </div>

        {/* Heading */}
        <h1 style={{ fontSize: 'clamp(40px,7vw,80px)', fontWeight: 900, lineHeight: 1.05, letterSpacing: '-0.04em', marginBottom: 24, opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(30px)', transition: 'all 1s ease 0.2s', maxWidth: 900 }}>
          <span style={{ background: 'linear-gradient(135deg,#fff 0%,#94a3b8 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Detect & Fix</span>
          <br />
          <span style={{ background: 'linear-gradient(135deg,#3b82f6,#8b5cf6,#06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>AI Bias</span>
          <span style={{ background: 'linear-gradient(135deg,#fff 0%,#94a3b8 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}> in Your Models
          </span>
        </h1>

        <p style={{ fontSize: 'clamp(15px,2vw,19px)', color: '#94a3b8', maxWidth: 620, lineHeight: 1.7, marginBottom: 40, opacity: visible ? 1 : 0, transition: 'opacity 1s ease 0.4s' }}>
          FairSight AI is the first India-specific algorithmic auditing platform. Upload any dataset, run our <strong style={{ color: '#f1f5f9' }}>10-step bias detection pipeline</strong>, and get actionable mitigation in seconds.
        </p>

        {/* CTA Buttons */}
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 64, opacity: visible ? 1 : 0, transition: 'opacity 1s ease 0.6s' }}>
          <button onClick={() => router.push('/login')}
            style={{ padding: '14px 32px', borderRadius: 12, background: 'linear-gradient(135deg,#3b82f6,#6366f1)', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 15, fontWeight: 700, boxShadow: '0 8px 24px rgba(59,130,246,0.4)', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: 8 }}
            onMouseEnter={e => { (e.target as HTMLButtonElement).style.transform = 'translateY(-2px)'; (e.target as HTMLButtonElement).style.boxShadow = '0 12px 32px rgba(59,130,246,0.5)'; }}
            onMouseLeave={e => { (e.target as HTMLButtonElement).style.transform = ''; (e.target as HTMLButtonElement).style.boxShadow = '0 8px 24px rgba(59,130,246,0.4)'; }}>
            🚀 Start Free Audit
          </button>
          <button onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
            style={{ padding: '14px 32px', borderRadius: 12, background: 'transparent', border: '1px solid rgba(255,255,255,0.12)', color: '#94a3b8', cursor: 'pointer', fontSize: 15, fontWeight: 600, transition: 'all 0.2s' }}
            onMouseEnter={e => { (e.target as HTMLButtonElement).style.borderColor = 'rgba(59,130,246,0.4)'; (e.target as HTMLButtonElement).style.color = '#fff'; }}
            onMouseLeave={e => { (e.target as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.12)'; (e.target as HTMLButtonElement).style.color = '#94a3b8'; }}>
            Learn More ↓
          </button>
        </div>

        {/* Animated stats */}
        <div style={{ display: 'flex', gap: 40, flexWrap: 'wrap', justifyContent: 'center', opacity: visible ? 1 : 0, transition: 'opacity 1s ease 0.8s' }}>
          {STATS.map((s, i) => (
            <div key={i} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 900, background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{s.val}</div>
              <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Pipeline visualization */}
      <section style={{ position: 'relative', zIndex: 1, padding: '80px 40px', background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(8px)' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto', textAlign: 'center' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#3b82f6', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 12 }}>HOW IT WORKS</div>
          <h2 style={{ fontSize: 38, fontWeight: 800, marginBottom: 16, letterSpacing: '-0.03em' }}>10-Step Bias Detection Pipeline</h2>
          <p style={{ color: '#64748b', fontSize: 16, marginBottom: 56 }}>Every audit runs through our comprehensive pipeline automatically</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 16 }}>
            {[
              { n: 1, label: 'Data Validation', icon: '✅' },
              { n: 2, label: 'Proxy Detection', icon: '🔍' },
              { n: 3, label: 'AIF360 Metrics', icon: '⚖️' },
              { n: 4, label: 'SHAP Explainability', icon: '🧩' },
              { n: 5, label: 'Intersectional Analysis', icon: '🔀' },
              { n: 6, label: 'Compliance Mapping', icon: '📋' },
              { n: 7, label: 'AI Narrative', icon: '🤖' },
              { n: 8, label: 'Counterfactual Sim', icon: '🔄' },
              { n: 9, label: 'PDF Report', icon: '📄' },
              { n: 10, label: 'Save to Supabase', icon: '💾' },
            ].map((s, i) => (
              <div key={i} style={{ padding: '20px 16px', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', textAlign: 'center', transition: 'all 0.3s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(59,130,246,0.3)'; (e.currentTarget as HTMLDivElement).style.background = 'rgba(59,130,246,0.07)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-4px)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.07)'; (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.03)'; (e.currentTarget as HTMLDivElement).style.transform = ''; }}>
                <div style={{ fontSize: 24, marginBottom: 8 }}>{s.icon}</div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#3b82f6' }}>Step {s.n}</div>
                <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4, color: '#e2e8f0' }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" style={{ position: 'relative', zIndex: 1, padding: '80px 40px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#8b5cf6', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 12 }}>CAPABILITIES</div>
            <h2 style={{ fontSize: 38, fontWeight: 800, letterSpacing: '-0.03em' }}>Everything You Need for<br />Responsible AI</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 20 }}>
            {FEATURES.map((f, i) => (
              <div key={i} style={{ padding: 28, borderRadius: 16, background: 'rgba(17,24,39,0.8)', border: '1px solid rgba(255,255,255,0.06)', transition: 'all 0.3s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(59,130,246,0.25)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-4px)'; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 12px 40px rgba(0,0,0,0.3)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.06)'; (e.currentTarget as HTMLDivElement).style.transform = ''; (e.currentTarget as HTMLDivElement).style.boxShadow = ''; }}>
                <div style={{ fontSize: 32, marginBottom: 16 }}>{f.icon}</div>
                <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>{f.title}</div>
                <div style={{ fontSize: 14, color: '#64748b', lineHeight: 1.6 }}>{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* India compliance section */}
      <section style={{ position: 'relative', zIndex: 1, padding: '60px 40px', background: 'linear-gradient(135deg, rgba(59,130,246,0.08), rgba(139,92,246,0.06))' }}>
        <div style={{ maxWidth: 800, margin: '0 auto', textAlign: 'center' }}>
          <div style={{ fontSize: 40, marginBottom: 20 }}>🇮🇳</div>
          <h2 style={{ fontSize: 32, fontWeight: 800, marginBottom: 16 }}>Built for India's AI Ecosystem</h2>
          <p style={{ color: '#64748b', fontSize: 16, lineHeight: 1.7, marginBottom: 40 }}>
            FairSight is the only platform tuned for India's sensitive attributes — caste, community, religion, pincode-based proxies — and aligned with <strong style={{ color: '#93c5fd' }}>DPDP 2023</strong>, <strong style={{ color: '#93c5fd' }}>GDPR</strong>, and <strong style={{ color: '#93c5fd' }}>EU AI Act</strong>.
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            {['DPDP 2023', 'GDPR Ready', 'EU AI Act', 'AIF360', 'SHAP', 'ISO 42001'].map((tag, i) => (
              <span key={i} style={{ padding: '6px 16px', borderRadius: 99, background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', color: '#93c5fd', fontSize: 13, fontWeight: 600 }}>{tag}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Fairness score animation */}
      <section style={{ position: 'relative', zIndex: 1, padding: '80px 40px' }}>
        <div style={{ maxWidth: 700, margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: 32, fontWeight: 800, marginBottom: 40 }}>Real-time Fairness Scoring</h2>
          <div style={{ padding: '40px', borderRadius: 20, background: 'rgba(17,24,39,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <div style={{ fontSize: 80, fontWeight: 900, color: '#10b981', marginBottom: 8, fontVariantNumeric: 'tabular-nums' }}>{counter}%</div>
            <div style={{ color: '#475569', marginBottom: 20 }}>Overall Fairness Score</div>
            <div style={{ height: 8, borderRadius: 99, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${counter}%`, borderRadius: 99, background: 'linear-gradient(90deg,#10b981,#3b82f6)', transition: 'width 0.1s' }} />
            </div>
          </div>
        </div>
      </section>

      {/* CTA Footer */}
      <section style={{ position: 'relative', zIndex: 1, padding: '80px 40px', textAlign: 'center' }}>
        <h2 style={{ fontSize: 42, fontWeight: 900, marginBottom: 20, letterSpacing: '-0.03em' }}>
          Ready to Audit Your AI?
        </h2>
        <p style={{ color: '#64748b', fontSize: 16, marginBottom: 40, maxWidth: 480, margin: '0 auto 40px' }}>
          Join organizations using FairSight AI to build responsible, fair, and compliant AI systems.
        </p>
        <button onClick={() => router.push('/login')}
          style={{ padding: '16px 48px', borderRadius: 14, background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 17, fontWeight: 700, boxShadow: '0 12px 40px rgba(59,130,246,0.4)', transition: 'all 0.2s' }}
          onMouseEnter={e => { (e.target as HTMLButtonElement).style.transform = 'translateY(-3px)'; }}
          onMouseLeave={e => { (e.target as HTMLButtonElement).style.transform = ''; }}>
          🚀 Start Your Free Audit →
        </button>
        <div style={{ marginTop: 60, fontSize: 12, color: '#1e293b' }}>
          FairSight AI 3.0 · Made with ❤️ for Responsible AI in India · DPDP 2023 Compliant
        </div>
      </section>
    </div>
  );
}
