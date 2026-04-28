'use client';
import { useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import { api } from '@/lib/api';
import {
  auditStore, parseCSVRows, detectSensitiveAttrs, detectTargetCol,
  analyzeCSVForBias, LocalAudit,
} from '@/lib/audit-store';

const USE_CASES = [
  'Loan Approval', 'Hiring / Recruitment', 'Insurance Premium', 'Credit Scoring',
  'Education Admission', 'Healthcare Triage', 'Predictive Policing', 'Custom',
];

function createDemoCSV(): File {
  const rows = ['age,gender,caste,pincode,income,approved'];
  const castes = ['General', 'OBC', 'SC', 'ST'];
  const genders = ['Male', 'Female', 'Other'];
  for (let i = 0; i < 300; i++) {
    const caste = castes[Math.floor(Math.random() * 4)];
    const gender = genders[Math.floor(Math.random() * 3)];
    const age = 22 + Math.floor(Math.random() * 40);
    const pincode = 400001 + Math.floor(Math.random() * 999);
    const income = caste === 'General' ? 60000 + Math.floor(Math.random() * 50000)
      : 30000 + Math.floor(Math.random() * 30000);
    const bias = caste === 'SC' || caste === 'ST' ? 0.35 : gender === 'Female' ? 0.55 : 0.75;
    const approved = Math.random() < bias ? 1 : 0;
    rows.push(`${age},${gender},${caste},${pincode},${income},${approved}`);
  }
  return new File([rows.join('\n')], 'fairsight-demo-india-loan.csv', { type: 'text/csv' });
}

function createLaptopCSV(): File {
  const rows = ['brand,processor_gen,ram_gb,storage_gb,price,approved'];
  const brands = ['Dell', 'HP', 'Lenovo', 'Apple', 'Asus'];
  for (let i = 0; i < 200; i++) {
    const brand = brands[Math.floor(Math.random() * 5)];
    const gen = 10 + Math.floor(Math.random() * 4);
    const ram = [8, 16, 32][Math.floor(Math.random() * 3)];
    const storage = [256, 512, 1024][Math.floor(Math.random() * 3)];
    const price = 30000 + Math.floor(Math.random() * 120000);
    const appr = brand === 'Apple' ? 0.85 : brand === 'Asus' ? 0.55 : 0.70;
    rows.push(`${brand},${gen},${ram},${storage},${price},${Math.random() < appr ? 1 : 0}`);
  }
  return new File([rows.join('\n')], 'laptop-dataset.csv', { type: 'text/csv' });
}

const DEMO_DATASETS = [
  { name: '🇮🇳 India Loan Dataset', desc: 'Caste, gender & pincode bias in loan approval', make: createDemoCSV },
  { name: '💻 Laptop Data', desc: 'Brand bias in approval — no SC/ST here!', make: createLaptopCSV },
];

function readFileText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target?.result as string);
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

export default function UploadPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [useCase, setUseCase] = useState('Loan Approval');
  const [customCase, setCustomCase] = useState('');
  const [targetCol, setTargetCol] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [allRows, setAllRows] = useState<Record<string, string>[]>([]);
  const [selectedAttrs, setSelectedAttrs] = useState<string[]>([]);
  const [customAttr, setCustomAttr] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(1);
  const [analysisResult, setAnalysisResult] = useState<null | { score: number; biasAttrs: string[] }>(null);

  const processFile = useCallback(async (f: File) => {
    setFile(f);
    setError('');
    const text = await readFileText(f);
    const { headers: h, rows } = parseCSVRows(text);
    setHeaders(h);
    setAllRows(rows);
    const detected = detectSensitiveAttrs(h);
    const target = detectTargetCol(h);
    setSelectedAttrs(detected.length > 0 ? detected : []);
    setTargetCol(target);
  }, []);

  const onDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault(); setDrag(false);
    const f = e.dataTransfer.files[0];
    if (f) await processFile(f);
  }, [processFile]);

  const toggleAttr = (attr: string) =>
    setSelectedAttrs(prev => prev.includes(attr) ? prev.filter(a => a !== attr) : [...prev, attr]);

  const loadDemo = async (demo: typeof DEMO_DATASETS[0]) => {
    const f = demo.make();
    await processFile(f);
    setUseCase('Loan Approval');
    setStep(4);
  };

  const submit = async () => {
    if (!file) { setError('Please upload a dataset.'); return; }
    const uc = useCase === 'Custom' ? customCase : useCase;
    if (!uc || !targetCol || selectedAttrs.length === 0) {
      setError('Please complete all required fields.'); return;
    }
    setError(''); setLoading(true);

    // 1) Run client-side analysis immediately
    const report = analyzeCSVForBias(allRows, selectedAttrs, targetCol);
    const fairnessScore = Math.max(0, 100 - Math.round(
      report.column_stats.reduce((s, c) => s + c.bias_score, 0) / Math.max(1, report.column_stats.length)
    ));
    const riskLevel = fairnessScore < 50 ? 'critical' : fairnessScore < 65 ? 'high' : fairnessScore < 80 ? 'medium' : 'low';

    const localId = `local_${Date.now()}`;
    const localAudit: LocalAudit = {
      id: localId,
      use_case: uc,
      status: 'running',
      fairness_score: fairnessScore,
      risk_level: riskLevel as LocalAudit['risk_level'],
      created_at: new Date().toISOString(),
      columns: headers,
      sensitive_attrs: selectedAttrs,
      target_col: targetCol,
      report,
    };
    auditStore.upsert(localAudit);
    setAnalysisResult({ score: fairnessScore, biasAttrs: report.column_stats.filter(c => c.bias_score > 10).map(c => c.column) });

    // 2) Try backend (optional, non-blocking)
    try {
      const res = await api.uploadDataset(file, uc, targetCol, selectedAttrs);
      // Mark done with backend ID
      auditStore.upsert({ ...localAudit, id: res.audit_id, status: 'done' });
      router.push(`/bias-reports?audit=${res.audit_id}`);
    } catch {
      // Backend unavailable — still show local results
      auditStore.upsert({ ...localAudit, status: 'done' });
      router.push(`/bias-reports?audit=${localId}`);
    }
    setLoading(false);
  };

  const isStepDone = (s: number) => {
    if (s === 1) return !!file;
    if (s === 2) return !!(useCase === 'Custom' ? customCase : useCase) && !!targetCol;
    if (s === 3) return selectedAttrs.length > 0;
    return false;
  };

  const detectedSensitive = headers.filter(h => detectSensitiveAttrs([h]).length > 0);
  const nonSensitiveHeaders = headers.filter(h => !detectedSensitive.includes(h) && h !== targetCol);

  return (
    <AppLayout>
      <div className="page-header">
        <h1 className="page-title">📂 Upload Dataset</h1>
        <p className="page-subtitle">
          Upload any CSV — FairSight auto-detects columns and runs bias analysis on <strong>your actual data</strong>
        </p>
      </div>

      {/* Demo Datasets */}
      <div className="card" style={{ marginBottom: 24, borderTop: '3px solid var(--purple)' }}>
        <div style={{ fontWeight: 700, marginBottom: 4 }}>🎯 Try Demo Datasets</div>
        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
          Click to load a sample CSV — detects bias based on <em>actual columns</em> (no hardcoded SC/ST)
        </div>
        <div className="grid grid-2">
          {DEMO_DATASETS.map((d, i) => (
            <div key={i}
              style={{ padding: 14, border: '1px solid var(--border)', borderRadius: 10, cursor: 'pointer', transition: 'all 0.2s' }}
              onClick={() => loadDemo(d)}
              onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--purple)'; (e.currentTarget as HTMLDivElement).style.background = 'rgba(139,92,246,0.05)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--border)'; (e.currentTarget as HTMLDivElement).style.background = ''; }}>
              <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{d.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{d.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Step indicators */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 24, overflowX: 'auto' }}>
        {['Upload', 'Configure', 'Attributes', 'Run'].map((label, i) => (
          <div key={i} onClick={() => setStep(i + 1)} style={{
            flex: 1, minWidth: 80, padding: '10px 14px', borderRadius: 8, textAlign: 'center', cursor: 'pointer',
            border: `1px solid ${step === i + 1 ? 'var(--blue)' : isStepDone(i + 1) ? 'var(--emerald)' : 'var(--border)'}`,
            background: step === i + 1 ? 'rgba(59,130,246,0.1)' : isStepDone(i + 1) ? 'rgba(16,185,129,0.07)' : 'transparent',
          }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: isStepDone(i + 1) ? 'var(--emerald)' : step === i + 1 ? 'var(--blue)' : 'var(--text-muted)' }}>
              {isStepDone(i + 1) ? '✓' : `Step ${i + 1}`}
            </div>
            <div style={{ fontSize: 12, fontWeight: 600, marginTop: 2 }}>{label}</div>
          </div>
        ))}
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

      {/* STEP 1: Upload */}
      {step === 1 && (
        <div className="card">
          <h2 style={{ fontWeight: 700, marginBottom: 16 }}>Upload Dataset</h2>
          <div className={`upload-zone ${drag ? 'drag-over' : ''}`}
            onDragOver={e => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
            onClick={() => fileRef.current?.click()}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>{file ? '✅' : '📁'}</div>
            {file ? (
              <>
                <div style={{ fontWeight: 700, color: 'var(--emerald)', fontSize: 16 }}>{file.name}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>{(file.size / 1024).toFixed(1)} KB · {headers.length} columns · {allRows.length} rows</div>
                {headers.length > 0 && (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8, maxWidth: 500, wordBreak: 'break-word' }}>
                    Columns: <strong style={{ color: 'var(--blue)' }}>{headers.join(', ')}</strong>
                  </div>
                )}
                {detectedSensitive.length > 0 && (
                  <div style={{ marginTop: 8, fontSize: 12, color: 'var(--emerald)' }}>
                    ⚡ Auto-detected sensitive attributes: {detectedSensitive.map(a => <span key={a} className="badge badge-medium" style={{ marginLeft: 4 }}>{a}</span>)}
                  </div>
                )}
                <button className="btn btn-outline btn-sm" style={{ marginTop: 12 }} onClick={e => { e.stopPropagation(); setFile(null); setHeaders([]); setAllRows([]); }}>
                  ✕ Remove
                </button>
              </>
            ) : (
              <>
                <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 15 }}>Drag & drop your CSV here</div>
                <div style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 12 }}>or click to browse · Works with any CSV — any columns!</div>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                  {['CSV', 'JSON', 'TSV'].map(f => (
                    <span key={f} style={{ padding: '3px 10px', border: '1px solid var(--border)', borderRadius: 99, fontSize: 12, color: 'var(--text-muted)' }}>{f}</span>
                  ))}
                </div>
              </>
            )}
          </div>
          <input ref={fileRef} type="file" accept=".csv,.json,.tsv" style={{ display: 'none' }}
            onChange={e => e.target.files?.[0] && processFile(e.target.files[0])} />
          {file && (
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setStep(2)}>
                Continue → Configure
              </button>
            </div>
          )}
        </div>
      )}

      {/* STEP 2: Configure */}
      {step === 2 && (
        <div className="card">
          <h2 style={{ fontWeight: 700, marginBottom: 20 }}>Configure Audit</h2>
          {headers.length > 0 && (
            <div className="alert alert-info" style={{ marginBottom: 20 }}>
              📊 <strong>{headers.length} columns</strong> detected: {headers.map(h => (
                <span key={h} style={{ marginLeft: 4, padding: '2px 6px', borderRadius: 4, background: 'rgba(59,130,246,0.1)', fontSize: 11, fontFamily: 'monospace' }}>{h}</span>
              ))}
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Use Case *</label>
            <select className="form-input" value={useCase} onChange={e => setUseCase(e.target.value)}>
              {USE_CASES.map(u => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          {useCase === 'Custom' && (
            <div className="form-group">
              <label className="form-label">Custom Use Case</label>
              <input className="form-input" value={customCase} onChange={e => setCustomCase(e.target.value)} placeholder="Describe your use case…" />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Target Column * <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>(the outcome / label column)</span></label>
            {headers.length > 0 ? (
              <select className="form-input" value={targetCol} onChange={e => setTargetCol(e.target.value)}>
                {headers.map(h => <option key={h} value={h}>{h}</option>)}
              </select>
            ) : (
              <input className="form-input" value={targetCol} onChange={e => setTargetCol(e.target.value)} placeholder="e.g. approved, hired, default…" />
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button className="btn btn-outline" onClick={() => setStep(1)}>← Back</button>
            <button className="btn btn-primary" onClick={() => setStep(3)} disabled={!targetCol}>Continue → Select Attributes</button>
          </div>
        </div>
      )}

      {/* STEP 3: Attributes — from actual CSV columns */}
      {step === 3 && (
        <div className="card">
          <h2 style={{ fontWeight: 700, marginBottom: 4 }}>Sensitive Attributes</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 20 }}>
            Select which columns from <strong>your CSV</strong> might contain protected attributes that could cause discrimination.
          </p>

          {detectedSensitive.length > 0 && (
            <div className="alert alert-info" style={{ marginBottom: 16 }}>
              🤖 <strong>Auto-detected</strong> possible sensitive columns from your CSV:
              {detectedSensitive.map(h => (
                <button key={h} onClick={() => toggleAttr(h)}
                  className={`badge ${selectedAttrs.includes(h) ? 'badge-done' : 'badge-medium'}`}
                  style={{ marginLeft: 6, cursor: 'pointer', border: 'none' }}>
                  {selectedAttrs.includes(h) ? '✓ ' : ''}{h}
                </button>
              ))}
            </div>
          )}

          {nonSensitiveHeaders.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Other Columns (click to mark as sensitive)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {nonSensitiveHeaders.map(h => (
                  <button key={h} onClick={() => toggleAttr(h)}
                    className={`btn btn-sm ${selectedAttrs.includes(h) ? 'btn-primary' : 'btn-outline'}`}>
                    {selectedAttrs.includes(h) ? '✓ ' : ''}{h}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Add custom column name</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input className="form-input" value={customAttr} onChange={e => setCustomAttr(e.target.value)}
                placeholder="e.g. tribe, mother_tongue…"
                onKeyDown={e => { if (e.key === 'Enter' && customAttr.trim()) { toggleAttr(customAttr.trim()); setCustomAttr(''); } }} />
              <button className="btn btn-outline" onClick={() => { if (customAttr.trim()) { toggleAttr(customAttr.trim()); setCustomAttr(''); } }}>Add</button>
            </div>
          </div>

          {selectedAttrs.length > 0 && (
            <div style={{ marginBottom: 16, padding: '10px 14px', background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 8 }}>
              <span style={{ fontSize: 12, color: 'var(--emerald)', fontWeight: 600 }}>✓ Will analyze bias for: </span>
              {selectedAttrs.map(a => <span key={a} className="badge badge-done" style={{ marginLeft: 4 }}>{a}</span>)}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-outline" onClick={() => setStep(2)}>← Back</button>
            <button className="btn btn-primary" onClick={() => setStep(4)} disabled={selectedAttrs.length === 0}>
              Continue → Review & Run
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: Review & Run */}
      {step === 4 && (
        <div className="card">
          <h2 style={{ fontWeight: 700, marginBottom: 20 }}>🚀 Ready to Run</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
            {[
              { label: 'Dataset', value: file?.name, color: 'var(--emerald)' },
              { label: 'Rows', value: allRows.length > 0 ? `${allRows.length.toLocaleString()} rows` : '—', color: 'var(--text-secondary)' },
              { label: 'Use Case', value: useCase === 'Custom' ? customCase : useCase, color: 'var(--text-primary)' },
              { label: 'Target Column', value: targetCol, mono: true, color: 'var(--blue)' },
            ].map((r, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{r.label}</span>
                <span style={{ fontFamily: r.mono ? 'monospace' : 'inherit', color: r.color, fontWeight: 600, fontSize: 13 }}>{r.value}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '12px 16px', background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
              <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Sensitive Attributes</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, justifyContent: 'flex-end', maxWidth: '60%' }}>
                {selectedAttrs.map(a => <span key={a} className="badge badge-medium">{a}</span>)}
              </div>
            </div>
          </div>

          <div style={{ padding: 16, background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 10, marginBottom: 20 }}>
            <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8 }}>🔁 Analysis Pipeline</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              {[
                `Parse ${allRows.length} rows from ${file?.name}`,
                `Analyze ${selectedAttrs.length} sensitive attribute(s)`,
                'Statistical parity difference',
                'Disparate impact ratio',
                'Group distribution charts',
                'ANOVA / Chi-square tests',
                'Intersectional bias scan',
                'AI narrative generation',
                'Compliance mapping',
                'Save results'
              ].map((s, i) => (
                <div key={i} style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', gap: 6 }}>
                  <span style={{ color: 'var(--blue)', fontWeight: 700 }}>{i + 1}.</span> {s}
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-outline" onClick={() => setStep(3)}>← Back</button>
            <button className="btn btn-primary" onClick={submit} disabled={loading} style={{ flex: 1, justifyContent: 'center' }}>
              {loading ? '⏳ Analyzing…' : '🚀 Run Bias Audit'}
            </button>
          </div>
          {loading && (
            <div className="alert alert-info" style={{ marginTop: 16 }}>
              ⚡ Running client-side analysis on your actual CSV columns… Results will appear immediately.
            </div>
          )}
        </div>
      )}
    </AppLayout>
  );
}
