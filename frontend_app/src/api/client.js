/**
 * Centralized API client.
 *
 * - Uses CRA env var REACT_APP_API_BASE_URL when provided, otherwise defaults to same-origin.
 * - In local dev, CRA `proxy` (package.json) can forward `/api/*` and `/health` to backend.
 * - Backend security uses header-based auth:
 *    - X-USER (any non-empty string)
 *    - X-ROLE (ADMIN | MANAGER | USER)
 */

const DEFAULT_BASE_URL = "";

// PUBLIC_INTERFACE
export function getApiBaseUrl() {
  /** Returns base URL for backend API (env-based). */
  return (process.env.REACT_APP_API_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, "");
}

function buildAuthHeaders({ user, role } = {}) {
  const headers = {};
  if (user) headers["X-USER"] = user;
  if (role) headers["X-ROLE"] = role;
  return headers;
}

async function request(path, { method = "GET", body, headers = {}, auth } = {}) {
  const base = getApiBaseUrl();
  const url = `${base}${path.startsWith("/") ? "" : "/"}${path}`;

  const res = await fetch(url, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...buildAuthHeaders(auth),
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

function toIsoLocalDate(date) {
  if (!date) return null;
  if (typeof date === "string") return date.slice(0, 10);
  return new Date(date).toISOString().slice(0, 10);
}

function mapDefectToUi(d) {
  return {
    id: `D-${d.id}`,
    backendId: d.id,
    title: d.title || "",
    description: d.description || "",
    severity: d.severity || "MEDIUM",
    status: d.status || "OPEN",
    area: d.productLine || d.location || "",
    reporter: d.reportedBy?.name || d.reportedBy?.email || "",
    createdAt: d.reportedDate ? `${d.reportedDate}T00:00:00.000Z` : new Date().toISOString(),
  };
}

function mapUiToCreateDefect(form) {
  return {
    title: form.title,
    description: form.description || "",
    severity: form.severity,
    status: form.status,
    reportedDate: toIsoLocalDate(form.createdAt) || toIsoLocalDate(new Date()),
    location: form.area || "",
    productLine: form.area || "",
    reportedById: null,
    assignedToId: null,
  };
}

function mapUiToUpdateDefect(form) {
  return mapUiToCreateDefect(form);
}

function mapActionToUi(a) {
  return {
    id: `A-${a.id}`,
    backendId: a.id,
    defectId: a.defectId != null ? `D-${a.defectId}` : "",
    defectBackendId: a.defectId ?? a.defect?.id ?? null,
    title: a.action || "",
    owner: a.assignee?.name || a.assignee?.email || "",
    dueDate: a.dueDate || "",
    status: a.status || "OPEN",
    notes: a.notes || "",
  };
}

function mapUiToCreateAction(form) {
  const defectBackendId =
    form.defectBackendId ??
    (typeof form.defectId === "string" && form.defectId.startsWith("D-")
      ? Number(form.defectId.slice(2))
      : null);

  return {
    defectId: defectBackendId,
    action: form.title,
    status: form.status,
    dueDate: form.dueDate || null,
    assigneeId: null,
    notes: form.notes || "",
  };
}

function mapUiToUpdateAction(form) {
  return mapUiToCreateAction(form);
}

function mapRcaToUi(r) {
  return {
    backendId: r.id,
    id: `R-${r.id}`,
    defectBackendId: r.defectId,
    defectId: r.defectId != null ? `D-${r.defectId}` : "",
    why1: r.why1 || "",
    why2: r.why2 || "",
    why3: r.why3 || "",
    why4: r.why4 || "",
    why5: r.why5 || "",
    rootCause: r.rootCause || "",
  };
}

function mapUiToUpsertRca(form) {
  const defectBackendId =
    form.defectBackendId ??
    (typeof form.defectId === "string" && form.defectId.startsWith("D-")
      ? Number(form.defectId.slice(2))
      : null);

  return {
    defectId: defectBackendId,
    why1: form.why1 || "",
    why2: form.why2 || "",
    why3: form.why3 || "",
    why4: form.why4 || "",
    why5: form.why5 || "",
    rootCause: form.rootCause || "",
  };
}

function getPageContent(page) {
  // Spring Data Page<T> -> { content, ... }
  if (page && Array.isArray(page.content)) return page.content;
  if (Array.isArray(page)) return page;
  return [];
}

// PUBLIC_INTERFACE
export const api = {
  /** Public health endpoint. */
  health: () => request("/health"),
  /** Public info endpoint. */
  info: () => request("/api/info"),

  /** Dashboard metrics (requires auth headers). */
  dashboard: ({ auth } = {}) => request("/api/dashboard", { auth }),

  /** Defects CRUD (requires auth headers). */
  listDefects: ({ severity, status, q, page = 0, size = 50, auth } = {}) => {
    const params = new URLSearchParams();
    if (severity) params.set("severity", severity);
    if (status) params.set("status", status);
    if (q) params.set("q", q);
    params.set("page", String(page));
    params.set("size", String(size));
    return request(`/api/defects?${params.toString()}`, { auth }).then((p) => getPageContent(p).map(mapDefectToUi));
  },

  createDefect: ({ defect, auth } = {}) =>
    request("/api/defects", { method: "POST", body: mapUiToCreateDefect(defect), auth }).then(mapDefectToUi),

  updateDefect: ({ backendId, defect, auth } = {}) =>
    request(`/api/defects/${backendId}`, { method: "PUT", body: mapUiToUpdateDefect(defect), auth }).then(mapDefectToUi),

  deleteDefect: ({ backendId, auth } = {}) =>
    request(`/api/defects/${backendId}`, { method: "DELETE", auth }),

  /** RCA per defect (requires auth headers). */
  getRcaByDefect: ({ defectBackendId, auth } = {}) =>
    request(`/api/rca/defect/${defectBackendId}`, { auth }).then(mapRcaToUi),

  upsertRcaByDefect: ({ defectBackendId, rca, auth } = {}) =>
    request(`/api/rca/defect/${defectBackendId}`, { method: "PUT", body: mapUiToUpsertRca(rca), auth }).then(mapRcaToUi),

  deleteRcaByDefect: ({ defectBackendId, auth } = {}) =>
    request(`/api/rca/defect/${defectBackendId}`, { method: "DELETE", auth }),

  /** Corrective actions CRUD (requires auth headers). */
  listActions: ({ defectBackendId, status, overdueOnly, page = 0, size = 50, auth } = {}) => {
    const params = new URLSearchParams();
    if (defectBackendId != null) params.set("defectId", String(defectBackendId));
    if (status) params.set("status", status);
    if (overdueOnly != null) params.set("overdueOnly", String(overdueOnly));
    params.set("page", String(page));
    params.set("size", String(size));
    return request(`/api/corrective-actions?${params.toString()}`, { auth }).then((p) => getPageContent(p).map(mapActionToUi));
  },

  createAction: ({ action, auth } = {}) =>
    request("/api/corrective-actions", { method: "POST", body: mapUiToCreateAction(action), auth }).then(mapActionToUi),

  updateAction: ({ backendId, action, auth } = {}) =>
    request(`/api/corrective-actions/${backendId}`, { method: "PUT", body: mapUiToUpdateAction(action), auth }).then(mapActionToUi),

  deleteAction: ({ backendId, auth } = {}) =>
    request(`/api/corrective-actions/${backendId}`, { method: "DELETE", auth }),

  /** PDF export (requires MANAGER or ADMIN role). Returns Blob for download. */
  exportPdf: async ({ auth } = {}) => {
    const base = getApiBaseUrl();
    const url = `${base}/api/export/pdf`;
    const res = await fetch(url, { headers: buildAuthHeaders(auth) });
    if (!res.ok) throw new Error(`Export failed (${res.status})`);
    return res.blob();
  },
};
