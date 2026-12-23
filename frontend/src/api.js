export async function api(path, options = {}) {
  const token = localStorage.getItem('smart-campus-token');
  const headers = { ...(options.headers || {}) };

  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`/api${path}`, { ...options, headers });
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem('smart-campus-token');
      window.dispatchEvent(new Event('campus-session-expired'));
    }
    throw new Error(result.message || 'The request could not be completed.');
  }
  return result;
}

export function send(path, method, body) {
  return api(path, { method, body: JSON.stringify(body) });
}
