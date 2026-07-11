/**
 * client.js
 * ---------
 * A thin wrapper around fetch for our normal (non-streaming) JSON
 * requests. Streaming requests (report generation) are handled
 * separately in api/stream.js since they need raw fetch access to
 * the response body stream.
 */

let API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
if (API_URL.endsWith("/")) {
  API_URL = API_URL.slice(0, -1);
}

async function request(path, { method = "GET", body, token } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }

  return data;
}

export const api = {
  register: (payload) => request("/api/auth/register", { method: "POST", body: payload }),
  login: (payload) => request("/api/auth/login", { method: "POST", body: payload }),
  listReports: (token) => request("/api/reports", { token }),
  getReport: (id, token) => request(`/api/reports/${id}`, { token }),
  deleteReport: (id, token) => request(`/api/reports/${id}`, { method: "DELETE", token }),
  shareReport: (id, token) => request(`/api/reports/${id}/share`, { method: "POST", token }),
  unshareReport: (id, token) => request(`/api/reports/${id}/share`, { method: "DELETE", token }),

  // No token here on purpose -- this is the one endpoint anyone can hit.
  getPublicReport: (shareId) => request(`/api/public/reports/${shareId}`),

  // PDF isn't JSON, so this bypasses the request() helper and returns
  // a Blob directly for the caller to turn into a download link.
  async downloadPdf(id, token) {
    const res = await fetch(`${API_URL}/api/reports/${id}/pdf`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Failed to generate PDF");
    }
    return res.blob();
  },
};

export { API_URL };