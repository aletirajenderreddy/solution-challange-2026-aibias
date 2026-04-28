'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { getLocalAIResponse } from '@/lib/knowledge-base';

interface Msg { role: 'user' | 'bot'; content: string; provider?: string }

const QUICK_REPLIES = [
  'What is Statistical Parity?',
  'How does DPDP 2023 apply to AI?',
  'What are proxy variables?',
  'How to run a bias audit?',
  'Explain IBM AIF360',
  'What is intersectional bias?',
];

export function ChatBot() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: 'bot', content: 'Hi! I\'m FairSight Assistant with **triple-fallback AI**.\n\nAsk me about bias metrics, DPDP 2023, GDPR, EU AI Act, AIF360, or how to run an audit.', provider: 'local' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => Math.random().toString(36).slice(2));
  const [currentPage, setCurrentPage] = useState('dashboard');
  const bottomRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<{role:string;content:string}[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCurrentPage(window.location.pathname.replace('/', '') || 'dashboard');
    }
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs]);

  const send = useCallback(async (text: string) => {
    if (!text.trim() || loading) return;
    const userMsg: Msg = { role: 'user', content: text };
    setMsgs(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    historyRef.current = [...historyRef.current, { role: 'user', content: text }];

    try {
      // Try backend (Gemini → OpenRouter fallback happens server-side)
      const res = await Promise.race([
        api.chat(text, sessionId, historyRef.current, currentPage),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error('timeout')), 15000)),
      ]);
      const botMsg: Msg = { role: 'bot', content: res.reply, provider: res.provider };
      historyRef.current = [...historyRef.current, { role: 'assistant', content: res.reply }];
      setMsgs(prev => [...prev, botMsg]);
    } catch {
      // Frontend-side local knowledge fallback
      const localReply = getLocalAIResponse(text);
      const botMsg: Msg = { role: 'bot', content: localReply, provider: 'local' };
      historyRef.current = [...historyRef.current, { role: 'assistant', content: localReply }];
      setMsgs(prev => [...prev, botMsg]);
    }
    setLoading(false);
  }, [loading, sessionId, currentPage]);

  const renderContent = (content: string) => {
    // Simple markdown-ish rendering
    return content
      .split('\n')
      .map((line, i) => {
        const bold = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        const code = bold.replace(/`(.*?)`/g, '<code style="background:rgba(255,255,255,0.1);padding:1px 4px;border-radius:3px;font-family:monospace">$1</code>');
        return <p key={i} style={{ margin: '2px 0', lineHeight: 1.5 }} dangerouslySetInnerHTML={{ __html: code }} />;
      });
  };

  return (
    <>
      <button className="chat-fab" onClick={() => setOpen(o => !o)} title="FairSight AI Assistant">
        {open ? '✕' : '🤖'}
      </button>

      {open && (
        <div className="chat-window">
          <div className="chat-header">
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>🤖 FairSight Assistant</div>
              <div style={{ fontSize: 11, color: 'var(--emerald)' }}>● Gemini → OpenRouter → Local KB</div>
            </div>
            <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 18 }}>✕</button>
          </div>

          <div className="chat-messages">
            {msgs.map((m, i) => (
              <div key={i} className={`chat-msg ${m.role === 'user' ? 'user' : 'bot'}`}>
                {renderContent(m.content)}
                {m.provider && m.role === 'bot' && (
                  <div style={{ fontSize: 10, marginTop: 4, opacity: 0.5 }}>
                    via {m.provider === 'local' ? '📚 local KB' : m.provider === 'gemini' ? '🌟 Gemini' : '🔵 OpenRouter'}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="chat-msg bot">
                <div style={{ display: 'flex', gap: 4 }}>
                  {[0,1,2].map(i => (
                    <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--blue)', animation: `pulse 1s ${i * 0.2}s infinite` }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick replies */}
          {msgs.length <= 2 && (
            <div style={{ padding: '8px 12px', borderTop: '1px solid var(--border)', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {QUICK_REPLIES.map(q => (
                <button key={q} onClick={() => send(q)} style={{ fontSize: 11, padding: '4px 8px', borderRadius: 99, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.04)', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                  {q}
                </button>
              ))}
            </div>
          )}

          <div className="chat-input-area">
            <input
              className="chat-input"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send(input)}
              placeholder="Ask about bias, compliance, AIF360…"
              disabled={loading}
            />
            <button
              className="btn btn-primary btn-sm"
              onClick={() => send(input)}
              disabled={loading || !input.trim()}
            >→</button>
          </div>
        </div>
      )}
    </>
  );
}
