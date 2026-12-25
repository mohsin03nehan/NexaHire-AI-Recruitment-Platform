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

export const studentApi = {
  getProfile: () => apiFetch('/student/profile'),
  updateProfile: (payload) => apiFetch('/student/profile', { method: 'PUT', body: JSON.stringify(payload) }),
};

export const recruiterApi = {
  getCompany: () => apiFetch('/recruiter/company'),
  createCompany: (payload) => apiFetch('/recruiter/company', { method: 'POST', body: JSON.stringify(payload) }),
  updateCompany: (payload) => apiFetch('/recruiter/company', { method: 'PUT', body: JSON.stringify(payload) }),
  listJobs: () => apiFetch('/recruiter/jobs'),
  getJob: (id) => apiFetch(`/recruiter/jobs/${id}`),
  createJob: (payload) => apiFetch('/recruiter/jobs', { method: 'POST', body: JSON.stringify(payload) }),
  updateJob: (id, payload) => apiFetch(`/recruiter/jobs/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  publishJob: (id) => apiFetch(`/recruiter/jobs/${id}/publish`, { method: 'PATCH' }),
  closeJob: (id) => apiFetch(`/recruiter/jobs/${id}/close`, { method: 'PATCH' }),
  deleteJob: (id) => apiFetch(`/recruiter/jobs/${id}`, { method: 'DELETE' }),
};

export const jobsApi = {
  list: (params = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null),
    ).toString();
    return apiFetch(`/jobs${query ? `?${query}` : ''}`);
  },
  get: (id) => apiFetch(`/jobs/${id}`),
};

export const adminApi = {
  listCompanies: (status) => apiFetch(`/admin/companies${status ? `?status=${status}` : ''}`),
  verifyCompany: (id) => apiFetch(`/admin/companies/${id}/verify`, { method: 'PATCH' }),
  rejectCompany: (id, reason) => apiFetch(`/admin/companies/${id}/reject`, {
    method: 'PATCH', body: JSON.stringify({ reason }),
  }),
};

export const notificationApi = {
  list: () => apiFetch('/notifications'),
  markRead: (id) => apiFetch(`/notifications/${id}/read`, { method: 'PATCH' }),
};
