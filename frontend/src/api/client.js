const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message = body?.message || `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return body;
}

export function fetchLogs(params) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  ).toString();
  return request(`/audit-logs?${query}`);
}

export function fetchFacets() {
  return request('/audit-logs/facets');
}

export function bulkUploadLogs(logs) {
  return request('/audit-logs/bulk', {
    method: 'POST',
    body: JSON.stringify({ logs }),
  });
}
