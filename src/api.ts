import type { Corpus } from '../shared/schema';

const H = { 'content-type': 'application/json', 'x-chronosentinel': '1' };

export class ApiError extends Error {
  constructor(readonly status: number, message: string, readonly body: unknown) {
    super(message);
  }
}

async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: body instanceof FormData ? { 'x-chronosentinel': '1' } : H,
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new ApiError(res.status, data?.error ?? res.statusText, data);
  return data as T;
}

export const api = {
  atlas: () => call<Corpus>('GET', '/api/atlas'),
  session: () => call<{ authenticated: boolean; enabled: boolean }>('GET', '/api/admin/session'),
  login: (password: string) => call('POST', '/api/admin/login', { password }),
  logout: () => call('POST', '/api/admin/logout', {}),
  corpus: () => call<Corpus>('GET', '/api/admin/corpus'),
  integrity: () => call<{ level: string; entity: string; message: string }[]>('GET', '/api/admin/integrity'),
  history: (q: { type?: string; id?: string; limit?: number } = {}) => {
    const p = new URLSearchParams(Object.entries(q).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)]));
    return call<HistoryEntry[]>('GET', `/api/admin/history?${p}`);
  },
  create: (type: string, e: unknown) => call<{ id: string }>('POST', `/api/admin/entities/${type}`, e),
  update: (type: string, id: string, e: unknown) => call<{ id: string }>('PUT', `/api/admin/entities/${type}/${encodeURIComponent(id)}`, e),
  setStatus: (type: string, id: string, status: string) =>
    call('POST', `/api/admin/entities/${type}/${encodeURIComponent(id)}/status`, { status }),
  remove: (type: string, id: string) => call('DELETE', `/api/admin/entities/${type}/${encodeURIComponent(id)}`),
  upload: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return call<{ url: string; mime: string; bytes: number }>('POST', '/api/admin/upload', fd);
  },
  import: (body: { format: 'corpus' | 'geojson'; mode: 'merge' | 'replace'; dryRun: boolean; data: unknown }) =>
    call<ImportReport>('POST', '/api/admin/import', body),
};

export interface HistoryEntry {
  at: string;
  action: string;
  type?: string;
  id?: string;
  summary: string;
  before?: unknown;
  after?: unknown;
}
export interface ImportReport {
  dryRun: boolean;
  created: string[];
  updated: string[];
  errors: string[];
  valid: boolean;
  issues?: { level: string; entity: string; message: string }[];
  schemaIssues?: { path: (string | number)[]; message: string }[];
}
