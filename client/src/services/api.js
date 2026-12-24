const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

export async function apiFetch(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      credentials: 'include',
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    });
  } catch {
    const err = new Error('Cannot reach the server. Check that the API is running and try again');
    err.status = 0;
    throw err;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || 'Request failed. Try again');
    err.status = res.status;
    throw err;
  }
  return data;
}

export const authApi = {
  me: () => apiFetch('/auth/me'),
  login: (payload) => apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) => apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => apiFetch('/auth/logout', { method: 'POST' }),
};

export function dashboardPathFor(role) {
  if (role === 'student') return '/student';
  if (role === 'recruiter') return '/recruiter';
  if (role === 'admin') return '/admin';
  return '/login';
}
