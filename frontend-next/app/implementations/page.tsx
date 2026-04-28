'use client';
import { useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import { api } from '@/lib/api';

const SENSITIVE_ATTRS = ['gender', 'caste', 'religion', 'age', 'pincode', 'district', 'community', 'language'];
const USE_CASES = ['Loan Approval', 'Hiring / Recruitment', 'Insurance Premium', 'Credit Scoring', 'Education Admission', 'Healthcare Triage', 'Custom'];

export default function ImplementationsPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [useCase, setUseCase] = useState('');
  const [customCase, setCustomCase] = useState('');
  const [targetCol, setTargetCol] = useState('');
  const [selectedAttrs, setSelectedAttrs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(1);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDrag(false);
    const f = e.dataTransfer.files[0];
    if (f) setFile(f);
  }, []);

  const toggleAttr = (attr: string) => {
    setSelectedAttrs(prev => prev.includes(attr) ? prev.filter(a => a !== attr) : [...prev, attr]);
  };

  const submit = async () => {
    if (!file) { setError('Please upload a dataset file.'); return; }
    const uc = useCase === 'Custom' ? customCase : useCase;
    if (!uc) { setError('Please select or enter a use case.'); return; }
    if (!targetCol) { setError('Please specify the target column.'); return; }
    if (selectedAttrs.length === 0) { setError('Select at least one sensitive attribute.'); return; }
    setError(''); setLoading(true);
    try {
      const res = await api.uploadDataset(file, uc, targetCol, selectedAttrs);
      router.push(`/ui?audit=${res.audit_id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed. Backend may be waking up — try again in 30s.');
      setLoading(false);
    }
  };

  const isStepDone = (s: number) => {
    if (s === 1) return !!file;
    if (s === 2) return !!(useCase === 'Custom' ? customCase : useCase) && !!targetCol;
    if (s === 3) return selectedAttrs.length > 0;
    return false;
  };

  return (
    <AppLayout>
      <div className="page-header">
        <h1 className="page-title">⚡ Implementations</h1>
        <p className="page-subtitle">Upload dataset, configure bias audit, and run the 10-step ML pipeline</p>
      </div>

      {/* Step indicators */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 28 }}>
        {['Upload Dataset', 'Configure Audit', 'Sensitive Attrs', 'Run Pipeline'].map((label, i) => (
          <div key={i} onClick={() => setStep(i + 1)} style={{ flex: 1, padding: '10px 16px', borderRadius: 8, border: `1px solid ${step === i + 1 ? 'var(--blue)' : isStepDone(i + 1) ? 'var(--emerald)' : 'var(--border)'}`, background: step === i + 1 ? 'rgba(59,130,246,0.1)' : isStepDone(i + 1) ? 'rgba(16,185,129,0.07)' : 'transparent', cursor: 'pointer', textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: isStepDone(i + 1) ? 'var(--emerald)' : step === i + 1 ? 'var(--blue)' : 'var(--text-muted)', fontWeight: 600 }}>STEP {i + 1}</div>
            <div style={{ fontSize: 13, fontWeight: 600, marginTop: 2 }}>{label}</div>
          </div>
        ))}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {step === 1 && (
        <div className="card">
          <h2 style={{ fontWeight: 700, marginBottom: 16 }}>Upload Dataset</h2>
          <div
            className={`upload-zone ${drag ? 'drag-over' : ''}`}
            onDragOver={e => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
            onClick={() => fileRef.current?.click()}
          >
            <div style={{ fontSize: 40, marginBottom: 12 }}>📁</div>
            {file ? (
              <>
                <div style={{ fontWeight: 700, color: 'var(--emerald)' }}>✓ {file.name}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>{(file.size / 1024).toFixed(1)} KB</div>
              </>
            ) : (
              <>
                <div style={{ fontWeight: 600, marginBottom: 6 }}>Drag & drop your dataset here</div>
                <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Supports CSV, JSON • Max 50MB</div>
              </>
            )}
          </div>
          <input ref={fileRef} type="file" accept=".csv,.json" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && setFile(e.target.files[0])} />
          {file && (
            <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setStep(2)}>
              Continue → Configure Audit
            </button>
          )}

          <div style={{ marginTop: 24, padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
            <div style={{ fontWeight: 600, marginBottom: 10 }}>Pipeline Steps (10-stage)</div>
            {['Data Validation', 'Proxy Variable Detection', 'Bias Metrics Computation', 'SHAP Explainability', 'Intersectional Analysis', 'Compliance Mapping', 'AI Narrative Generation', 'Counterfactual Simulation', 'PDF Report Generation', 'Save to Supabase'].map((s, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                <span style={{ color: 'var(--blue)', fontWeight: 700, width: 24 }}>{i + 1}.</span>
                <span style={{ color: 'var(--text-secondary)' }}>{s}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="card">
          <h2 style={{ fontWeight: 700, marginBottom: 20 }}>Configure Audit</h2>
          <div className="form-group">
            <label className="form-label">Use Case *</label>
            <select className="form-input" value={useCase} onChange={e => setUseCase(e.target.value)}>
              <option value="">Select use case…</option>
              {USE_CASES.map(u => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          {useCase === 'Custom' && (
            <div className="form-group">
              <label className="form-label">Custom Use Case</label>
              <input className="form-input" value={customCase} onChange={e => setCustomCase(e.target.value)} placeholder="e.g. Police Predictive Policing" />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Target Column * <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>(the column model predicts)</span></label>
            <input className="form-input" value={targetCol} onChange={e => setTargetCol(e.target.value)} placeholder="e.g. approved, hired, outcome" />
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button className="btn btn-outline" onClick={() => setStep(1)}>← Back</button>
            <button className="btn btn-primary" onClick={() => setStep(3)} disabled={!useCase || !targetCol}>Continue → Sensitive Attributes</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="card">
          <h2 style={{ fontWeight: 700, marginBottom: 8 }}>Sensitive Attributes</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 20 }}>Select attributes that may cause discrimination (India-specific)</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 24 }}>
            {SENSITIVE_ATTRS.map(attr => (
              <button key={attr} onClick={() => toggleAttr(attr)} className={`btn ${selectedAttrs.includes(attr) ? 'btn-primary' : 'btn-outline'}`}>
                {selectedAttrs.includes(attr) ? '✓ ' : ''}{attr}
              </button>
            ))}
          </div>
          <div style={{ marginBottom: 16 }}>
            <label className="form-label">Custom attribute</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input className="form-input" placeholder="e.g. tribe, district…" id="custom-attr" />
              <button className="btn btn-outline" onClick={() => {
                const inp = document.getElementById('custom-attr') as HTMLInputElement;
                if (inp.value.trim()) { toggleAttr(inp.value.trim()); inp.value = ''; }
              }}>Add</button>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-outline" onClick={() => setStep(2)}>← Back</button>
            <button className="btn btn-primary" onClick={() => setStep(4)} disabled={selectedAttrs.length === 0}>Continue → Run Pipeline</button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="card">
          <h2 style={{ fontWeight: 700, marginBottom: 20 }}>Ready to Run</h2>
          <div style={{ display: 'grid', gap: 12, marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
              <span style={{ color: 'var(--text-muted)' }}>Dataset</span>
              <span style={{ color: 'var(--emerald)', fontWeight: 600 }}>{file?.name}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
              <span style={{ color: 'var(--text-muted)' }}>Use Case</span>
              <span style={{ fontWeight: 600 }}>{useCase === 'Custom' ? customCase : useCase}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
              <span style={{ color: 'var(--text-muted)' }}>Target Column</span>
              <span style={{ fontFamily: 'monospace', color: 'var(--blue)' }}>{targetCol}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '12px 16px', background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
              <span style={{ color: 'var(--text-muted)' }}>Sensitive Attributes</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, justifyContent: 'flex-end' }}>
                {selectedAttrs.map(a => <span key={a} className="badge badge-medium">{a}</span>)}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-outline" onClick={() => setStep(3)}>← Back</button>
            <button className="btn btn-primary" onClick={submit} disabled={loading} style={{ flex: 1, justifyContent: 'center' }}>
              {loading ? '⏳ Submitting to Pipeline…' : '🚀 Run Bias Audit'}
            </button>
          </div>
          {loading && (
            <div className="alert alert-info" style={{ marginTop: 16 }}>
              Pipeline started! You&apos;ll be redirected to the live results view…
            </div>
          )}
        </div>
      )}
    </AppLayout>
  );
}
