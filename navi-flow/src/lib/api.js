/**
 * Cookie-based auth: no more localStorage tokens.
 *
 * The browser sends the httpOnly cookies automatically; we just need
 * `credentials: "include"` on every fetch. On 401 we attempt one silent
 * refresh, then retry the original request. If the refresh fails the
 * user is bounced to /login.
 */

let refreshInFlight = null;

const refreshOnce = () => {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = fetch("/api/auth/refresh", {
    method: "POST",
    credentials: "include",
  })
    .then((r) => r.ok)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
};

const doFetch = async (path, init) => {
  const res = await fetch(`/api${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  return res;
};

const request = async (path, { method = "GET", body, _isRetry } = {}) => {
  const init = { method, body: body ? JSON.stringify(body) : undefined };
  let res = await doFetch(path, init);

  // One silent refresh + retry on 401 (but never for the auth endpoints themselves)
  if (res.status === 401 && !_isRetry && !path.startsWith("/auth/")) {
    const refreshed = await refreshOnce();
    if (refreshed) {
      return request(path, { method, body, _isRetry: true });
    }
    // Refresh failed — clear local state, let the app handle redirect
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      window.location.href = "/login";
    }
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.details = data.details;
    throw err;
  }
  return res.status === 204 ? null : res.json();
};

const qs = (params) =>
  "?" +
  Object.entries(params)
    .filter(([, v]) => v != null)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join("&");

export const api = {
  auth: {
    register: (email, password) =>
      request("/auth/register", { method: "POST", body: { email, password } }),
    login: (email, password) =>
      request("/auth/login", { method: "POST", body: { email, password } }),
    logout: () => request("/auth/logout", { method: "POST" }),
    me: () => request("/auth/me"),
    forgotPassword: (email) =>
      request("/auth/forgot-password", { method: "POST", body: { email } }),
    resetPassword: (token, newPassword) =>
      request("/auth/reset-password", { method: "POST", body: { token, newPassword } }),
  },
  trips: {
    list: () => request("/trips"),
    get: (id) => request(`/trips/${id}`),
    create: (data) => request("/trips", { method: "POST", body: data }),
    update: (id, data) => request(`/trips/${id}`, { method: "PATCH", body: data }),
    delete: (id) => request(`/trips/${id}`, { method: "DELETE" }),
    replaceStops: (id, stops) =>
      request(`/trips/${id}/stops`, { method: "PUT", body: { stops } }),
    markVisited: (id, stopId) =>
      request(`/trips/${id}/stops/${stopId}/visit`, { method: "POST" }),
    replacePacking: (id, items) =>
      request(`/trips/${id}/packing`, { method: "PUT", body: { items } }),
    togglePackingItem: (id, itemId, checked) =>
      request(`/trips/${id}/packing/${itemId}`, { method: "PATCH", body: { checked } }),
  },
  ai: {
    itinerary: (data) => request("/itinerary/generate", { method: "POST", body: data }),
    pack: (data) => request("/pack/generate", { method: "POST", body: data }),
    chatHistory: (tripId) => request(`/trips/${tripId}/chat`),
    // Streaming chat — returns an async iterator of text deltas
    chatStream: async function* (tripId, message) {
      const res = await fetch(`/api/trips/${tripId}/chat`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Chat failed");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";
        for (const ev of events) {
          const line = ev.split("\n").find((l) => l.startsWith("data: "));
          if (!line) continue;
          const payload = JSON.parse(line.slice(6));
          if (payload.delta) yield payload.delta;
          if (payload.error) throw new Error(payload.error);
          if (payload.done) return;
        }
      }
    },
  },
  weather: (lat, lng) => request(`/weather${qs({ lat, lng })}`),
  currency: (from, to, amount) => request(`/currency${qs({ from, to, amount })}`),
};
