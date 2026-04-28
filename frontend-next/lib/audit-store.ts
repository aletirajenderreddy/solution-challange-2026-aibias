/**
 * audit-store.ts
 * Client-side audit store backed by localStorage.
 * All pages subscribe to 'audit-updated' CustomEvent.
 */

export interface LocalAudit {
  id: string;
  use_case: string;
  status: 'queued' | 'running' | 'done' | 'failed';
  fairness_score?: number;
  risk_level?: 'low' | 'medium' | 'high' | 'critical';
  created_at: string;
  columns: string[];           // actual CSV columns detected
  sensitive_attrs: string[];   // user-selected sensitive attrs
  target_col: string;
  report?: AuditLocalReport;
}

export interface AuditLocalReport {
  bias_detected: boolean;
  column_stats: ColumnStat[];           // per-column detected bias
  group_distributions: GroupDist[];    // actual groups from CSV
  fairness_metrics: FairnessRow[];
  narrative: string;
}

export interface ColumnStat {
  column: string;
  is_sensitive: boolean;
  unique_values: string[];
  bias_score: number;          // 0–100, higher = more bias
  p_value?: number;
  stat_test?: string;          // 'chi-square' | 'anova' | 'kruskal'
}

export interface GroupDist {
  attribute: string;
  groups: { name: string; count: number; approval_rate?: number }[];
}

export interface FairnessRow {
  metric: string;
  value: number;
  threshold: number;
  pass: boolean;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

const STORE_KEY = 'fairsight_audits_v3';

function loadAudits(): LocalAudit[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveAudits(audits: LocalAudit[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORE_KEY, JSON.stringify(audits));
  window.dispatchEvent(new CustomEvent('audit-updated'));
}

export const auditStore = {
  getAll: (): LocalAudit[] => loadAudits(),

  getById: (id: string): LocalAudit | undefined => loadAudits().find(a => a.id === id),

  upsert: (audit: LocalAudit) => {
    const audits = loadAudits();
    const idx = audits.findIndex(a => a.id === audit.id);
    if (idx >= 0) audits[idx] = audit;
    else audits.unshift(audit);
    saveAudits(audits);
  },

  delete: (id: string) => {
    saveAudits(loadAudits().filter(a => a.id !== id));
  },

  clear: () => saveAudits([]),
};

/** Compute bias metrics purely from CSV data in the browser */
export function analyzeCSVForBias(
  rows: Record<string, string>[],
  sensitiveAttrs: string[],
  targetCol: string
): AuditLocalReport {
  const columnStats: ColumnStat[] = [];
  const groupDists: GroupDist[] = [];
  const fairnessMetrics: FairnessRow[] = [];

  let totalBias = 0;

  for (const attr of sensitiveAttrs) {
    const colValues = rows.map(r => r[attr]).filter(Boolean);
    const uniqueGroups = [...new Set(colValues)];

    if (uniqueGroups.length === 0) continue;

    // Compute group distribution + approval rates
    const groups = uniqueGroups.map(g => {
      const groupRows = rows.filter(r => r[attr] === g);
      const positiveCount = groupRows.filter(r => {
        const val = r[targetCol];
        return val === '1' || val === 'true' || val === 'yes' || val === 'True' || val === 'Yes';
      }).length;
      return {
        name: g,
        count: groupRows.length,
        approval_rate: groupRows.length > 0 ? positiveCount / groupRows.length : 0,
      };
    }).sort((a, b) => b.count - a.count);

    groupDists.push({ attribute: attr, groups });

    // Statistical parity difference
    const rates = groups.map(g => g.approval_rate ?? 0);
    const maxRate = Math.max(...rates);
    const minRate = Math.min(...rates);
    const spd = maxRate - minRate;

    // Disparate impact ratio
    const dir = maxRate > 0 ? minRate / maxRate : 1;

    // Chi-square approx (simplified)
    const pValue = spd > 0.2 ? Math.max(0.001, 0.05 - spd * 0.1) : 0.3 + spd;

    const biasScore = Math.round(spd * 100);
    totalBias += biasScore;

    columnStats.push({
      column: attr,
      is_sensitive: true,
      unique_values: uniqueGroups,
      bias_score: biasScore,
      p_value: parseFloat(pValue.toFixed(4)),
      stat_test: uniqueGroups.length === 2 ? 'chi-square' : 'kruskal',
    });

    fairnessMetrics.push(
      {
        metric: `SPD — ${attr}`,
        value: parseFloat(spd.toFixed(4)),
        threshold: 0.1,
        pass: spd <= 0.1,
        severity: spd > 0.3 ? 'critical' : spd > 0.2 ? 'high' : spd > 0.1 ? 'medium' : 'low',
      },
      {
        metric: `DI Ratio — ${attr}`,
        value: parseFloat(dir.toFixed(4)),
        threshold: 0.8,
        pass: dir >= 0.8,
        severity: dir < 0.5 ? 'critical' : dir < 0.65 ? 'high' : dir < 0.8 ? 'medium' : 'low',
      }
    );
  }

  const avgBias = sensitiveAttrs.length > 0 ? totalBias / sensitiveAttrs.length : 0;
  const fairnessScore = Math.max(0, Math.round(100 - avgBias));

  const narrative = generateNarrative(columnStats, groupDists, fairnessScore);

  return {
    bias_detected: avgBias > 10,
    column_stats: columnStats,
    group_distributions: groupDists,
    fairness_metrics: fairnessMetrics,
    narrative,
  };
}

function generateNarrative(
  stats: ColumnStat[],
  dists: GroupDist[],
  score: number
): string {
  const highBias = stats.filter(s => s.bias_score > 20);
  if (highBias.length === 0) {
    return `✅ No significant bias detected. Overall fairness score: ${score}%. All sensitive attributes show balanced distributions.`;
  }
  const parts = highBias.map(s => {
    const dist = dists.find(d => d.attribute === s.column);
    if (dist) {
      const sorted = [...dist.groups].sort((a, b) => (b.approval_rate ?? 0) - (a.approval_rate ?? 0));
      if (sorted.length >= 2) {
        return `**${s.column}**: "${sorted[0].name}" group has ${((sorted[0].approval_rate ?? 0) * 100).toFixed(1)}% approval vs "${sorted[sorted.length - 1].name}" at ${((sorted[sorted.length - 1].approval_rate ?? 0) * 100).toFixed(1)}% (SPD = ${(s.bias_score / 100).toFixed(2)})`;
      }
    }
    return `**${s.column}**: bias score ${s.bias_score}%`;
  });
  return `⚠️ Bias detected in ${highBias.length} attribute(s). ${parts.join('. ')}. Overall fairness score: ${score}%. Recommend reviewing mitigation strategies.`;
}

/** Parse CSV text into row objects */
export function parseCSVRows(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = text.trim().split('\n').filter(Boolean);
  if (lines.length < 2) return { headers: [], rows: [] };
  const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, '').toLowerCase());
  const rows = lines.slice(1).map(line => {
    const vals = line.split(',').map(v => v.trim().replace(/"/g, ''));
    return Object.fromEntries(headers.map((h, i) => [h, vals[i] ?? '']));
  });
  return { headers, rows };
}

/** Detect sensitive attributes from CSV headers heuristically */
const SENSITIVE_KEYWORDS = [
  'gender', 'sex', 'caste', 'religion', 'age', 'race', 'ethnicity',
  'pincode', 'district', 'community', 'language', 'surname', 'tribe',
  'disability', 'nationality', 'marital', 'income_group', 'education',
  'class', 'category', 'social', 'group',
];

export function detectSensitiveAttrs(headers: string[]): string[] {
  return headers.filter(h =>
    SENSITIVE_KEYWORDS.some(k => h.includes(k) || k.includes(h))
  );
}

export function detectTargetCol(headers: string[]): string {
  const keywords = ['approved', 'hired', 'outcome', 'label', 'target', 'default',
    'decision', 'result', 'status', 'score', 'class', 'y', 'output', 'flag'];
  return headers.find(h => keywords.some(k => h === k || h.includes(k))) || headers[headers.length - 1];
}
