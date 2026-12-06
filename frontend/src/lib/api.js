// Service layer: every backend call goes through here.
export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Empty = same origin (the built app is served by Spring Boot itself). Override with VITE_API_BASE.
const BASE = (import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '');
const TOKEN_KEY = 'engish.token';
const USER_KEY = 'engish.user';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};

const isLoggedIn = () => !!store.get(TOKEN_KEY);
const user = () => { try { return JSON.parse(store.get(USER_KEY)); } catch { return null; } };
function logout() { store.del(TOKEN_KEY); store.del(USER_KEY); }

async function request(method, path, body, requiresAuth = true) {
  const headers = { 'Content-Type': 'application/json' };
  const token = store.get(TOKEN_KEY);
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Cannot reach the Engish backend. Is it running?');
  }
  const text = await res.text();
  let data = null;
  if (text) { try { data = JSON.parse(text); } catch { /* non-JSON body */ } }
  if (res.status === 401 && requiresAuth) {
    logout();
    window.dispatchEvent(new Event('engish:logout'));
    throw new ApiError(401, 'UNAUTHORIZED', 'Your session expired. Please sign in again.');
  }
  if (!res.ok) {
    throw new ApiError(res.status, (data && data.code) || 'ERROR', (data && data.message) || `Request failed (${res.status}).`);
  }
  return data;
}

function saveUser(u) {
  store.set(USER_KEY, JSON.stringify(u));
  return u;
}

function saveLogin(auth) {
  store.set(TOKEN_KEY, auth.token);
  return saveUser(auth.user);
}

// Builds ?a=1&b=2, skipping empty values.
function qs(params) {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.set(k, v); });
  const s = p.toString();
  return s ? `?${s}` : '';
}

export const Api = {
  isLoggedIn, user, logout,
  login: async (email, password) => saveLogin(await request('POST', '/api/auth/login', { email, password }, false)),
  register: async (displayName, email, password) => saveLogin(await request('POST', '/api/auth/register', { displayName, email, password }, false)),
  scenarios: () => request('GET', '/api/scenarios'),
  scenario: (id) => request('GET', `/api/scenarios/${id}`),
  styles: () => request('GET', '/api/styles'),
  createSession: (scenarioId, styleId) => request('POST', '/api/sessions', { scenarioId, styleId }),
  getSession: (id) => request('GET', `/api/sessions/${id}`),
  sendTurn: (id, message) => request('POST', `/api/sessions/${id}/turns`, { message }),
  complete: (id) => request('POST', `/api/sessions/${id}/complete`),
  results: (id) => request('GET', `/api/sessions/${id}/results`),
  createAlternative: (id, turnId, styleId) => request('POST', `/api/sessions/${id}/alternative-replies`, { turnId, styleId }),
  history: (page = 0, size = 10, status) => request('GET', `/api/sessions/history${qs({ page, size, status })}`),
  deleteSession: (id) => request('DELETE', `/api/sessions/${id}`),

  // account
  updateProfile: async (displayName) => saveUser(await request('PATCH', '/api/auth/me', { displayName })),
  changePassword: (currentPassword, newPassword) => request('PUT', '/api/auth/me/password', { currentPassword, newPassword }),
  deleteAccount: (password) => request('DELETE', '/api/auth/me', { password }),

  // admin
  adminScenarios: (page = 0, size = 10, q) => request('GET', `/api/admin/scenarios${qs({ page, size, q })}`),
  adminScenario: (id) => request('GET', `/api/admin/scenarios/${id}`),
  createScenario: (body) => request('POST', '/api/admin/scenarios', body),
  updateScenario: (id, body) => request('PUT', `/api/admin/scenarios/${id}`, body),
  deleteScenario: (id) => request('DELETE', `/api/admin/scenarios/${id}`),
  adminCharacters: () => request('GET', '/api/admin/characters'),
  notifications: () => request('GET', '/api/notifications'),
  markNotificationRead: (id) => request('POST', `/api/notifications/${id}/read`),
  markAllNotificationsRead: () => request('POST', '/api/notifications/read-all'),
  // fetch (not EventSource) so the Authorization header can be sent and the token never appears in a URL
  openStream: (signal) => fetch(BASE + '/api/notifications/stream', {
    headers: { Authorization: `Bearer ${store.get(TOKEN_KEY)}`, Accept: 'text/event-stream' }, signal,
  }),
};
