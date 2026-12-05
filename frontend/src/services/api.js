const TOKEN_KEY = 'eswar_admin_token';
const PROD_BACKEND_URL = 'https://eswararmypoliceacademybackend.vercel.app';

function resolveApiBase(rawValue) {
  if (!rawValue || typeof rawValue !== 'string') {
    return PROD_BACKEND_URL;
  }

  const candidates = rawValue
    .split(/[\s,]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);

  for (const candidate of candidates) {
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        continue;
      }
      if (
        parsed.hostname.includes('eswararmypoliceacademybackend-gom17rj9m.vercel.app') ||
        parsed.hostname.includes('eswararmypoliceacademysince2016')
      ) {
        continue;
      }
      return parsed.origin;
    } catch {
      continue;
    }
  }

  return PROD_BACKEND_URL;
}

const API_BASE = resolveApiBase(import.meta.env.VITE_API_URL);

export function getAdminToken() {
  return sessionStorage.getItem(TOKEN_KEY) || '';
}

export function setAdminToken(token) {
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (options.auth) {
    const token = getAdminToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const fallbackMessage =
      res.status === 405 && !API_BASE
        ? 'Backend API URL is not configured (405). Set VITE_API_URL in Vercel Environment Variables and redeploy.'
        : `Request failed (${res.status})`;
    const err = new Error(data?.error || fallbackMessage);
    err.status = res.status;
    throw err;
  }

  return data;
}

export const api = {
  getSettings: () => request('/api/settings'),
  updateSettings: (settings) =>
    request('/api/settings/admin', {
      method: 'PUT',
      body: JSON.stringify(settings),
      auth: true,
    }),

  submitEnquiry: (payload) =>
    request('/api/enquiries/public', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  sendChatMessage: (payload) =>
    request('/api/chat/message', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getChatHistory: (sessionId) => request(`/api/chat/history/${encodeURIComponent(sessionId)}`),

  loginAdmin: (credentials) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  resetAdminPassword: (payload) =>
    request('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifyAdmin: () => request('/api/auth/me', { auth: true }),

  getAdminEnquiries: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.course && params.course !== 'All') qs.set('course', params.course);
    if (params.status && params.status !== 'All') qs.set('status', params.status);
    if (params.search) qs.set('search', params.search);
    if (params.handoff) qs.set('handoff', 'true');
    const query = qs.toString();
    return request(`/api/enquiries/admin${query ? `?${query}` : ''}`, { auth: true });
  },

  getAdminEnquiryDetail: (id) =>
    request(`/api/enquiries/admin/${encodeURIComponent(id)}`, { auth: true }),

  updateAdminEnquiry: (id, payload) =>
    request(`/api/enquiries/admin/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
      auth: true,
    }),

  deleteAdminEnquiry: (id) =>
    request(`/api/enquiries/admin/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    }),

  getWhatsAppStatus: () => request('/api/whatsapp/status', { auth: true }),
};
