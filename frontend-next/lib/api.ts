import { supabase } from './supabase';
import type { Audit } from './types';

const BASE = process.env.NEXT_PUBLIC_API_URL || 'https://fairsight-backend.onrender.com';

async function getHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function getFormHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const api = {
  health: () => fetch(`${BASE}/health`, { signal: AbortSignal.timeout(8000) }).then(r => r.json()),

  // Fixed: endpoint is /audits/dataset, config is JSON form field
  uploadDataset: async (file: File, useCase: string, targetCol: string, sensitiveAttrs: string[]) => {
    const form = new FormData();
    form.append('file', file);
    form.append('config', JSON.stringify({
      use_case: useCase,
      target_col: targetCol,
      sensitive_attrs: sensitiveAttrs,
      source_format: file.name.endsWith('.json') ? 'json' : 'csv',
    }));
    const headers = await getFormHeaders();
    const res = await fetch(`${BASE}/audits/dataset`, { method: 'POST', headers, body: form });
    if (!res.ok) throw new Error(await res.text());
    return res.json() as Promise<{ audit_id: string }>;
  },

  getAudit: async (id: string): Promise<Audit> => {
    const headers = await getHeaders();
    const res = await fetch(`${BASE}/audits/${id}`, { headers });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  listAudits: async (): Promise<Audit[]> => {
    const headers = await getHeaders();
    const res = await fetch(`${BASE}/audits`, { headers });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  rerunAudit: async (id: string) => {
    const headers = await getHeaders();
    return fetch(`${BASE}/audits/rerun/${id}`, { method: 'POST', headers }).then(r => r.json());
  },

  deleteAudit: async (id: string) => {
    const headers = await getHeaders();
    return fetch(`${BASE}/audits/${id}`, { method: 'DELETE', headers });
  },

  getReport: async (id: string) => {
    const headers = await getHeaders();
    const res = await fetch(`${BASE}/reports/${id}`, { headers });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  downloadReport: async (id: string, format: 'pdf' | 'excel') => {
    const headers = await getHeaders();
    const res = await fetch(`${BASE}/reports/${id}/download?format=${format}`, { headers });
    if (!res.ok) throw new Error(await res.text());
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fairsight-report-${id}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
    a.click();
  },

  applyFix: async (id: string, technique: string) => {
    const headers = await getHeaders();
    const res = await fetch(`${BASE}/fix/${id}`, {
      method: 'POST', headers, body: JSON.stringify({ technique }),
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  whatif: async (id: string, changes: Record<string, number | string>) => {
    const headers = await getHeaders();
    const res = await fetch(`${BASE}/whatif/${id}`, {
      method: 'POST', headers, body: JSON.stringify({ changes }),
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  // Fixed: response field is 'response', added session_id and history
  chat: async (message: string, sessionId: string, history: {role:string;content:string}[] = [], currentPage = 'dashboard') => {
    const headers = await getHeaders();
    const res = await fetch(`${BASE}/chatbot`, {
      method: 'POST', headers,
      body: JSON.stringify({ message, session_id: sessionId, history, current_page: currentPage }),
    });
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json() as { response: string; session_id: string; provider?: string };
    return { reply: data.response, session_id: data.session_id, provider: data.provider };
  },
};
