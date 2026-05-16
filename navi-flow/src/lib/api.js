const TOKEN_KEY = "naviflow_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

const request = async (path, { method = "GET", body, auth = true } = {}) => {
  const headers = { "Content-Type": "application/json" };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return res.status === 204 ? null : res.json();
};

export const api = {
  auth: {
    register: (email, password) => request("/auth/register", { method: "POST", body: { email, password }, auth: false }),
    login: (email, password) => request("/auth/login", { method: "POST", body: { email, password }, auth: false }),
    me: () => request("/auth/me"),
    forgotPassword: (email) => request("/auth/forgot-password", { method: "POST", body: { email }, auth: false }),
    resetPassword: (token, newPassword) =>
      request("/auth/reset-password", { method: "POST", body: { token, newPassword }, auth: false }),
  },
  trips: {
    list: () => request("/trips"),
    get: (id) => request(`/trips/${id}`),
    create: (data) => request("/trips", { method: "POST", body: data }),
    update: (id, data) => request(`/trips/${id}`, { method: "PATCH", body: data }),
  },
  checklist: {
    generate: (title, destination) =>
      request("/checklist/generate", { method: "POST", body: { title, destination } }),
  },
  admin: {
    users: () => request("/admin/users"),
  },
};
