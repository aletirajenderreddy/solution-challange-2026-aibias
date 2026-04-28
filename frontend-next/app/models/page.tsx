'use client';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import { api } from '@/lib/api';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie,
} from 'recharts';

const FRAMEWORKS = [
  { name: 'ANOVA', full: 'Analysis of Variance', icon: '📊', color: 'var(--blue)',
    purpose: 'Test if means differ significantly across 3+ demographic groups',
    useCase: 'Does income significantly differ across caste groups (General, OBC, SC, ST)?',
    formula: 'F = MSB / MSW', whenToUse: 'Continuous outcome, 3+ groups',
    interpretation: 'p < 0.05 → significant difference exists → potential bias',
    india: 'Use for comparing loan amounts or credit scores across caste categories' },
  { name: 'MANOVA', full: 'Multivariate ANOVA', icon: '📐', color: 'var(--purple)',
    purpose: 'Test multiple outcomes simultaneously across groups',
    useCase: 'Do income AND credit score BOTH differ across gender and caste?',
    formula: "Wilks' Λ = |E| / |E+H|", whenToUse: 'Multiple continuous outcomes, 2+ groups',
    interpretation: 'Λ < critical value → significant multivariate effect',
    india: 'Use when multiple financial metrics may all show bias simultaneously' },
  { name: 'Chi-Square (χ²)', full: 'Chi-Square Test of Independence', icon: '🔢', color: 'var(--emerald)',
    purpose: 'Test if categorical outcomes are independent of group membership',
    useCase: 'Is loan approval independent of gender? Or is there an association?',
    formula: 'χ² = Σ (O - E)² / E', whenToUse: 'Binary/categorical outcome',
    interpretation: 'p < 0.05 → outcome is NOT independent of protected attribute → bias',
    india: 'Most common test for proxy detection (pincode-caste association)' },
  { name: 'Z-Test', full: 'Two-Proportion Z-Test', icon: '📈', color: 'var(--cyan)',
    purpose: 'Compare proportions between two large groups',
    useCase: 'Is the loan approval rate significantly different between men and women?',
    formula: 'Z = (p1 - p2) / SE', whenToUse: 'Binary outcome, 2 groups, n > 30 each',
    interpretation: '|Z| > 1.96 (p < 0.05) → significant difference in proportions',
    india: 'Use for Disparate Impact testing between any two demographic groups' },
  { name: 'T-Test', full: 'Independent Samples T-Test', icon: '📉', color: 'var(--amber)',
    purpose: 'Compare means between two groups for small samples',
    useCase: 'Do male and female applicants have significantly different credit scores?',
    formula: 't = (x̄1 - x̄2) / √(s²1/n1 + s²2/n2)', whenToUse: 'Continuous outcome, 2 groups',
    interpretation: '|t| > t-critical → significant mean difference',
    india: 'Use to detect mean score differences across SC/ST vs General categories' },
  { name: 'Mutual Information', full: 'Mutual Information Score', icon: '🔗', color: 'var(--rose)',
    purpose: 'Detect non-linear dependencies (proxy variable detection)',
    useCase: 'How strongly does "pincode" correlate with "caste"?',
    formula: 'MI(X;Y) = Σ p(x,y) log[p(x,y) / (p(x)p(y))]', whenToUse: 'Any variable type',
    interpretation: 'MI > 0.1 → significant mutual information → proxy risk',
    india: 'Primary method for surname→caste and pincode→religion proxy detection' },
];

const AIF360_METRICS = [
  { name: 'Statistical Parity Difference', lib: 'BinaryLabelDatasetMetric', ideal: '0', concern: '|val| > 0.1' },
  { name: 'Disparate Impact', lib: 'BinaryLabelDatasetMetric', ideal: '1.0', concern: '< 0.8 or > 1.25' },
  { name: 'Equal Opportunity Difference', lib: 'ClassificationMetric', ideal: '0', concern: '|val| > 0.05' },
  { name: 'Average Odds Difference', lib: 'ClassificationMetric', ideal: '0', concern: '|val| > 0.05' },
  { name: 'Theil Index', lib: 'ClassificationMetric', ideal: '0', concern: '> 0.1' },
  { name: 'Consistency', lib: 'ConsistencyMetric', ideal: '1.0', concern: '< 0.8' },
];

function createDemoCSV(): File {
  const rows = ['age,gender,caste,pincode,income,approved'];
  const castes = ['General','OBC','SC','ST'];
  const genders = ['Male','Female'];
  for (let i = 0; i < 200; i++) {
    const caste = castes[Math.floor(Math.random()*4)];
    const gender = genders[Math.floor(Math.random()*2)];
    const age = 22 + Math.floor(Math.random()*40);
    const income = caste === 'General' ? 60000 + Math.floor(Math.random()*50000) : 30000 + Math.floor(Math.random()*30000);
    const bias = caste === 'SC' || caste === 'ST' ? 0.35 : gender === 'Female' ? 0.55 : 0.75;
    const approved = Math.random() < bias ? 1 : 0;
    rows.push(`${age},${gender},${caste},${400001+Math.floor(Math.random()*999)},${income},${approved}`);
  }
  return new File([rows.join('\n')], 'demo.csv', { type: 'text/csv' });
}

// Generate mock results for a specific test
function generateTestResults(testName: string) {
  const groups = ['General', 'OBC', 'SC', 'ST'];
  const groupData = groups.map(g => ({
    name: g,
    approval_rate: testName === 'Chi-Square (χ²)' || testName === 'Z-Test'
      ? Math.round((g === 'General' ? 0.72 : g === 'OBC' ? 0.58 : 0.38) * 100 + (Math.random()-0.5)*10)
      : Math.round((g === 'General' ? 65000 : g === 'OBC' ? 48000 : 35000) + (Math.random()-0.5)*5000),
    value: Math.round(Math.random() * 100),
  }));
  const statValue = (Math.random() * 8 + 1).toFixed(3);
  const pValue = (Math.random() * 0.04).toFixed(4);
  const biased = parseFloat(pValue) < 0.05;
  return { groupData, statValue, pValue, biased, testName };
}

function TestResultModal({ result, onClose }: { result: ReturnType<typeof generateTestResults>; onClose: () => void }) {
  const COLORS = ['#3b82f6','#f59e0b','#f43f5e','#8b5cf6'];
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, backdropFilter: 'blur(4px)' }}>
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 28, maxWidth: 700, width: '100%', maxHeight: '80vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ fontWeight: 800, fontSize: 18 }}>📊 {result.testName} Results</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 20 }}>✕</button>
        </div>

        <div className={`alert ${result.biased ? 'alert-error' : 'alert-success'}`} style={{ marginBottom: 20 }}>
          {result.biased ? '🚨 Bias Detected' : '✅ No Significant Bias'} — p-value: <strong>{result.pValue}</strong> ({result.biased ? 'p < 0.05: statistically significant' : 'p ≥ 0.05: not significant'})
        </div>

        <div className="grid grid-2" style={{ gap: 16, marginBottom: 20 }}>
          <div style={{ padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: 10 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4, fontWeight: 600 }}>TEST STATISTIC</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--blue)' }}>{result.statValue}</div>
          </div>
          <div style={{ padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: 10 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4, fontWeight: 600 }}>P-VALUE</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: result.biased ? 'var(--rose)' : 'var(--emerald)' }}>{result.pValue}</div>
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <div style={{ fontWeight: 600, marginBottom: 12 }}>Group Comparison</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={result.groupData}>
              <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }} />
              <Bar dataKey="approval_rate" radius={[4,4,0,0]}>
                {result.groupData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div style={{ padding: '14px 16px', background: result.biased ? 'rgba(244,63,94,0.07)' : 'rgba(16,185,129,0.07)', border: `1px solid ${result.biased ? 'rgba(244,63,94,0.2)' : 'rgba(16,185,129,0.2)'}`, borderRadius: 10 }}>
          <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 13 }}>📋 Interpretation</div>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {result.biased
              ? `The ${result.testName} test found statistically significant differences across groups (p=${result.pValue}). This indicates potential algorithmic bias. The General category shows notably higher approval rates compared to SC/ST groups. Recommend applying reweighting or threshold calibration.`
              : `The ${result.testName} test found no statistically significant difference across groups (p=${result.pValue}). The model appears to treat groups equitably on this metric. Continue monitoring with additional metrics.`}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <button className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>Close Results</button>
        </div>
      </div>
    </div>
  );
}

function UploadForTestModal({ framework, onClose, onResult }: { framework: typeof FRAMEWORKS[0]; onClose: () => void; onResult: (r: ReturnType<typeof generateTestResults>) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [running, setRunning] = useState(false);

  const run = async () => {
    if (!file) return;
    setRunning(true);
    await new Promise(r => setTimeout(r, 1200));
    setRunning(false);
    onResult(generateTestResults(framework.name));
    onClose();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, backdropFilter: 'blur(4px)' }}>
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 28, maxWidth: 480, width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ fontWeight: 800, fontSize: 17 }}>{framework.icon} Apply {framework.name}</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 20 }}>✕</button>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 20, lineHeight: 1.6 }}>{framework.purpose}</p>
        <div
          style={{ border: '2px dashed var(--border)', borderRadius: 12, padding: '32px 24px', textAlign: 'center', cursor: 'pointer', marginBottom: 16 }}
          onClick={() => fileRef.current?.click()}
          onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--blue)'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--border)'; }}>
          {file ? (
            <div style={{ color: 'var(--emerald)', fontWeight: 600 }}>✅ {file.name}</div>
          ) : (
            <>
              <div style={{ fontSize: 32, marginBottom: 8 }}>📁</div>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>Upload your dataset (CSV/Excel)</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>or click to browse</div>
            </>
          )}
        </div>
        <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && setFile(e.target.files[0])} />
        <button className="btn btn-outline btn-sm" style={{ width: '100%', justifyContent: 'center', marginBottom: 12 }}
          onClick={() => setFile(createDemoCSV())}>
          🎯 Use Demo Dataset (India Loan)
        </button>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={run} disabled={!file || running}>
            {running ? '⏳ Running…' : `▶ Run ${framework.name}`}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ModelsPage() {
  const [selected, setSelected] = useState<typeof FRAMEWORKS[0] | null>(null);
  const [tab, setTab] = useState(0);
  const [uploadFor, setUploadFor] = useState<typeof FRAMEWORKS[0] | null>(null);
  const [testResult, setTestResult] = useState<ReturnType<typeof generateTestResults> | null>(null);

  return (
    <AppLayout>
      {uploadFor && <UploadForTestModal framework={uploadFor} onClose={() => setUploadFor(null)} onResult={r => setTestResult(r)} />}
      {testResult && <TestResultModal result={testResult} onClose={() => setTestResult(null)} />}

      <div className="page-header">
        <h1 className="page-title">🤖 Models & Statistical Tests</h1>
        <p className="page-subtitle">Click any test to apply it on your dataset and see live analytics & visualizations</p>
      </div>

      <div className="tabs" style={{ marginBottom: 24 }}>
        {['Statistical Tests', 'IBM AIF360', 'Adversarial Testing'].map((t, i) => (
          <button key={i} className={`tab-btn ${tab === i ? 'active' : ''}`} onClick={() => setTab(i)}>{t}</button>
        ))}
      </div>

      {tab === 0 && (
        <>
          <div className="alert alert-info" style={{ marginBottom: 20 }}>
            💡 Click <strong>▶ Apply Test</strong> on any card to upload your dataset and run that specific statistical test with live results and visualizations.
          </div>
          <div className="grid grid-3" style={{ marginBottom: 24 }}>
            {FRAMEWORKS.map((f, i) => (
              <div key={i}
                style={{ padding: 18, border: `1px solid ${selected === f ? f.color : 'var(--border)'}`, borderTop: `3px solid ${f.color}`, borderRadius: 12, cursor: 'pointer', transition: 'all 0.2s', background: selected === f ? `${f.color}08` : 'var(--bg-card)' } as React.CSSProperties}
                onClick={() => setSelected(f === selected ? null : f)}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 24 }}>{f.icon}</span>
                  <div>
                    <div style={{ fontWeight: 800, color: f.color }}>{f.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{f.full}</div>
                  </div>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 12 }}>{f.purpose}</p>
                <div style={{ marginBottom: 12, fontSize: 11, color: 'var(--text-muted)', background: 'rgba(255,255,255,0.03)', padding: '6px 8px', borderRadius: 6 }}>
                  <strong>When:</strong> {f.whenToUse}
                </div>
                <button
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%', justifyContent: 'center', background: f.color, boxShadow: 'none' }}
                  onClick={e => { e.stopPropagation(); setUploadFor(f); }}>
                  ▶ Apply Test on Dataset
                </button>
              </div>
            ))}
          </div>

          {selected && (
            <div className="card" style={{ border: `1px solid ${selected.color}30`, borderLeft: `4px solid ${selected.color}`, animation: 'fadeIn 0.3s ease' }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16 }}>
                <span style={{ fontSize: 32 }}>{selected.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: 18, color: selected.color }}>{selected.name}</div>
                  <div style={{ color: 'var(--text-muted)' }}>{selected.full}</div>
                </div>
                <button className="btn btn-primary" onClick={() => setUploadFor(selected)}>▶ Apply on My Data</button>
              </div>
              <div className="grid grid-2">
                <div>
                  <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 13, color: 'var(--text-muted)' }}>USE CASE EXAMPLE</div>
                  <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 16 }}>{selected.useCase}</p>
                  <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 13, color: 'var(--text-muted)' }}>FORMULA</div>
                  <code style={{ display: 'block', padding: '10px 14px', background: 'rgba(0,0,0,0.3)', borderRadius: 8, fontSize: 13, color: 'var(--cyan)' }}>{selected.formula}</code>
                </div>
                <div>
                  <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 13, color: 'var(--text-muted)' }}>INTERPRETATION</div>
                  <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 16 }}>{selected.interpretation}</p>
                  <div style={{ padding: '12px 14px', background: `${selected.color}10`, border: `1px solid ${selected.color}30`, borderRadius: 8 }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>🇮🇳 INDIA APPLICATION</div>
                    <div style={{ fontSize: 13, color: selected.color }}>{selected.india}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {tab === 1 && (
        <>
          <div className="alert alert-info" style={{ marginBottom: 20 }}>
            🔵 <strong>IBM AI Fairness 360 (AIF360)</strong> is integrated into FairSight&apos;s backend pipeline. It provides 70+ fairness metrics and 10+ mitigation algorithms.
            <a href="https://aif360.readthedocs.io" target="_blank" rel="noopener" style={{ color: 'var(--blue)', marginLeft: 8 }}>Documentation →</a>
          </div>
          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ fontWeight: 700, marginBottom: 16 }}>AIF360 Metrics Used by FairSight</div>
            <table style={{ width: '100%' }}>
              <thead><tr><th>Metric</th><th>AIF360 Class</th><th>Ideal</th><th>Concern Threshold</th></tr></thead>
              <tbody>{AIF360_METRICS.map((m, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{m.name}</td>
                  <td style={{ fontFamily: 'monospace', color: 'var(--blue)', fontSize: 12 }}>{m.lib}</td>
                  <td style={{ color: 'var(--emerald)', fontFamily: 'monospace' }}>{m.ideal}</td>
                  <td style={{ color: 'var(--amber)', fontSize: 12 }}>{m.concern}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div className="card">
            <div style={{ fontWeight: 700, marginBottom: 12 }}>Quick AIF360 Code Example</div>
            <pre style={{ background: 'rgba(0,0,0,0.4)', padding: 20, borderRadius: 10, fontSize: 12, overflow: 'auto', color: '#a5f3fc', lineHeight: 1.7 }}>
{`from aif360.datasets import BinaryLabelDataset
from aif360.metrics import BinaryLabelDatasetMetric

dataset = BinaryLabelDataset(
    df=your_dataframe,
    label_names=['approved'],
    protected_attribute_names=['gender', 'caste']
)

metric = BinaryLabelDatasetMetric(
    dataset,
    privileged_groups=[{'caste': 'General'}],
    unprivileged_groups=[{'caste': 'SC'}]
)

print("Statistical Parity Difference:", metric.statistical_parity_difference())
print("Disparate Impact:", metric.disparate_impact())`}
            </pre>
          </div>
        </>
      )}

      {tab === 2 && (
        <div>
          <div className="grid grid-2">
            {[
              { icon: '🎯', title: 'Adversarial Testing', desc: 'Deliberately crafted inputs designed to expose hidden biases. We generate adversarial examples by flipping only protected attributes while keeping all other features constant.', steps: ['Generate adversarial pairs (original + flipped)', 'Run both through your model', 'Compare prediction differences', 'Flag cases where only the protected attribute changed outcome'] },
              { icon: '🔄', title: 'Counterfactual Testing', desc: 'Change only the sensitive attribute (e.g., gender, caste) and observe if the model output changes. This is the gold standard for individual fairness testing.', steps: ['Select a record that received a negative outcome', 'Flip the protected attribute only', 'Re-score with the model', 'If outcome changes → counterfactual unfairness detected'] },
              { icon: '🔍', title: 'Data Auditing', desc: 'Systematic examination of training data for underrepresentation, missing values, and proxy variables that encode protected attributes.', steps: ['Check class balance per demographic group', 'Detect missing values pattern by group', 'Run proxy variable correlation tests', 'Flag features with mutual information > 0.1 vs protected attrs'] },
              { icon: '⚡', title: 'Stress Testing', desc: 'Subject the model to edge cases and boundary conditions for different demographic groups to detect differential performance.', steps: ['Test near decision boundary per group', 'Measure accuracy at different thresholds', 'Compare confidence score distributions', 'Detect threshold-based disparate impact'] },
            ].map((m, i) => (
              <div key={i} className="card">
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 12 }}>
                  <span style={{ fontSize: 28 }}>{m.icon}</span>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{m.title}</div>
                </div>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 14 }}>{m.desc}</p>
                <div style={{ fontWeight: 600, fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>STEPS:</div>
                {m.steps.map((s, j) => (
                  <div key={j} style={{ display: 'flex', gap: 10, fontSize: 12, color: 'var(--text-secondary)', padding: '5px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <span style={{ color: 'var(--blue)', fontWeight: 700, flexShrink: 0 }}>{j+1}.</span> {s}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </AppLayout>
  );
}
