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

function isJwtStructurallyValid(token) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64);
    const payload = JSON.parse(json);
    if (!payload?.exp || payload.exp * 1000 <= Date.now()) {
      return false;
    }
    return payload.role === 'admin';
  } catch {
    return false;
  }
}

export function getAdminToken() {
  try {
    const token = sessionStorage.getItem(TOKEN_KEY) || '';
    if (token && !isJwtStructurallyValid(token)) {
      sessionStorage.removeItem(TOKEN_KEY);
      return '';
    }
    return token;
  } catch {
    return '';
  }
}

export function setAdminToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage restrictions in private browsing
  }
}

async function fetchWithTimeout(url, fetchOptions, timeoutMs = 15000) {
  if (fetchOptions.signal) {
    return fetch(url, fetchOptions);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...fetchOptions, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function request(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (options.auth) {
    const token = getAdminToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const maxAttempts = method === 'GET' && !options.signal ? 2 : 1;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const res = await fetchWithTimeout(`${API_BASE}${path}`, {
        ...options,
        headers,
      });

      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await res.json().catch(() => null)
        : null;

      if (!res.ok) {
        if (attempt < maxAttempts && [502, 503, 504].includes(res.status)) {
          await new Promise((r) => setTimeout(r, 450));
          continue;
        }
        const fallbackMessage =
          res.status === 405 && !API_BASE
            ? 'Backend API URL is not configured (405). Set VITE_API_URL in Vercel Environment Variables and redeploy.'
            : `Request failed (${res.status})`;
        const err = new Error(data?.error || fallbackMessage);
        err.status = res.status;
        if (data?.code) err.code = data.code;
        const retryHeader = res.headers.get('retry-after');
        const retrySeconds =
          data?.retryAfterSeconds ??
          (retryHeader && Number.isFinite(Number(retryHeader)) ? Number(retryHeader) : null);
        if (retrySeconds) err.retryAfterSeconds = retrySeconds;
        throw err;
      }

      return data;
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && (err.name === 'AbortError' || err instanceof TypeError)) {
        await new Promise((r) => setTimeout(r, 450));
        continue;
      }
      if (err.name === 'AbortError' && !options.signal) {
        const timeoutErr = new Error('Connection timed out. Please try again.');
        timeoutErr.name = 'AbortError';
        throw timeoutErr;
      }
      throw err;
    }
  }

  throw lastError;
}

export const api = {
  getSettings: () => request('/api/settings'),
  getAdminSettings: () => request('/api/settings/admin', { auth: true }),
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

  verifyAdmin: async () => {
    const token = getAdminToken();
    if (!token) {
      return { authenticated: false, admin: null };
    }
    return request('/api/auth/session', { auth: true });
  },

  getAdminEnquiries: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.course && params.course !== 'All') qs.set('course', params.course);
    if (params.status && params.status !== 'All') qs.set('status', params.status);
    if (params.search) qs.set('search', params.search);
    if (params.handoff) qs.set('handoff', 'true');
    if (params.since) qs.set('since', params.since);
    if (params.limit) qs.set('limit', String(params.limit));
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

  getAdminNotifications: () => request('/api/notifications/admin', { auth: true }),

  markNotificationRead: (id) =>
    request(`/api/notifications/admin/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
      auth: true,
    }),

  markAllNotificationsRead: () =>
    request('/api/notifications/admin/read-all', {
      method: 'POST',
      auth: true,
    }),

  sendTestNotification: () =>
    request('/api/notifications/admin/test', {
      method: 'POST',
      auth: true,
    }),

  getVideos: () => request('/api/videos'),

  getAnnouncements: (category = '') =>
    request(
      `/api/announcements${
        category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : ''
      }`
    ),

  getAdminAnnouncements: () => request('/api/announcements/admin', { auth: true }),

  createAnnouncement: (payload) =>
    request('/api/announcements/admin', {
      method: 'POST',
      body: JSON.stringify(payload),
      auth: true,
    }),

  updateAnnouncement: (id, payload) =>
    request(`/api/announcements/admin/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
      auth: true,
    }),

  deleteAnnouncement: (id) =>
    request(`/api/announcements/admin/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    }),

  getAdminVideos: () => request('/api/videos/admin', { auth: true }),

  addVideoLink: (payload) =>
    request('/api/videos/admin/link', {
      method: 'POST',
      body: JSON.stringify(payload),
      auth: true,
    }),

  deleteVideo: (id) =>
    request(`/api/videos/admin/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    }),

  async uploadVideoFile({ file, title, caption, onProgress, signal }) {
    const CHUNK_SIZE = 640 * 1024;
    const CONCURRENCY = 3;
    const MAX_RETRIES = 3;
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    const mimeType = file.type || inferMimeFromName(file.name) || 'video/mp4';

    const initRes = await request('/api/videos/admin/upload/init', {
      method: 'POST',
      body: JSON.stringify({
        title,
        caption,
        fileName: file.name,
        mimeType,
        fileSize: file.size,
        totalChunks,
      }),
      auth: true,
      signal,
    });

    const videoId = initRes.video.id;
    onProgress?.(5);

    let completedChunks = 0;

    async function sendChunkWithRetry(index) {
      const start = index * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, file.size);
      const buf = await file.slice(start, end).arrayBuffer();
      const dataBase64 = arrayBufferToBase64(buf);

      let lastErr;
      for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
        if (signal?.aborted) {
          throw new Error('Upload cancelled.');
        }
        try {
          await request(`/api/videos/admin/upload/${encodeURIComponent(videoId)}/chunk`, {
            method: 'POST',
            body: JSON.stringify({ index, dataBase64 }),
            auth: true,
            signal,
          });
          completedChunks += 1;
          const pct = Math.min(95, Math.round((completedChunks / totalChunks) * 90) + 5);
          onProgress?.(pct);
          return;
        } catch (err) {
          lastErr = err;
          if (signal?.aborted || err.name === 'AbortError' || err.status === 401) {
            throw err;
          }
          if (attempt < MAX_RETRIES) {
            await new Promise((r) => setTimeout(r, 500 * attempt));
          }
        }
      }
      throw lastErr;
    }

    try {
      let nextIndex = 0;
      const workers = Array.from(
        { length: Math.min(CONCURRENCY, totalChunks) },
        async () => {
          while (nextIndex < totalChunks) {
            const idx = nextIndex;
            nextIndex += 1;
            await sendChunkWithRetry(idx);
          }
        }
      );

      await Promise.all(workers);

      const doneRes = await request(
        `/api/videos/admin/upload/${encodeURIComponent(videoId)}/complete`,
        { method: 'POST', auth: true, signal }
      );
      onProgress?.(100);
      return doneRes;
    } catch (err) {
      await request(`/api/videos/admin/${encodeURIComponent(videoId)}`, {
        method: 'DELETE',
        auth: true,
      }).catch(() => {});
      if (err.name === 'AbortError') {
        throw new Error('Video upload was cancelled.');
      }
      throw err;
    }
  },
};

export function getVideoStreamUrl(videoId) {
  return `${API_BASE}/api/videos/${encodeURIComponent(videoId)}/stream`;
}

function inferMimeFromName(fileName = '') {
  const ext = fileName.split('.').pop().trim().toLowerCase();
  const map = {
    mp4: 'video/mp4',
    m4v: 'video/mp4',
    mov: 'video/quicktime',
    webm: 'video/webm',
    ogg: 'video/ogg',
    ogv: 'video/ogg',
    mkv: 'video/x-matroska',
    '3gp': 'video/3gpp',
    avi: 'video/x-msvideo',
  };
  return map[ext] || '';
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const parts = [];
  const step = 0x1000;
  for (let i = 0; i < bytes.length; i += step) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + step)));
  }
  return btoa(parts.join(''));
}
