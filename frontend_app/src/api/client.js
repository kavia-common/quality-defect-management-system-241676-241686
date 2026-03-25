/**
 * Centralized API client.
 * Uses CRA env var REACT_APP_API_BASE_URL when provided, otherwise defaults to same-origin.
 *
 * Note: This frontend is wired to the backend endpoints currently exposed in OpenAPI.
 * As backend expands (e.g., /api/defects), add methods here and pages will pick them up.
 */

const DEFAULT_BASE_URL = "";

// PUBLIC_INTERFACE
export function getApiBaseUrl() {
  /** Returns base URL for backend API (env-based). */
  return (process.env.REACT_APP_API_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, "");
}

async function request(path, { method = "GET", body, headers = {} } = {}) {
  const base = getApiBaseUrl();
  const url = `${base}${path.startsWith("/") ? "" : "/"}${path}`;

  const res = await fetch(url, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const contentType = res.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const payload = isJson ? await res.json() : await res.text();
      message = typeof payload === "string" ? payload : JSON.stringify(payload);
    } catch {
      // ignore parsing errors
    }
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  if (res.status === 204) return null;
  return isJson ? res.json() : res.text();
}

// PUBLIC_INTERFACE
export const api = {
  /** Health endpoint. */
  health: () => request("/health"),
  /** Basic info endpoint. */
  info: () => request("/api/info"),
};
