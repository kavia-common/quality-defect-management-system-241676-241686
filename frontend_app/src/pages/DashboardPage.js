import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../state/auth";

function countBy(items, key) {
  return items.reduce((acc, it) => {
    const v = it[key] ?? "UNKNOWN";
    acc[v] = (acc[v] || 0) + 1;
    return acc;
  }, {});
}

function BarRow({ label, value, max, tone }) {
  const pct = max <= 0 ? 0 : Math.round((value / max) * 100);
  const bg =
    tone === "primary"
      ? "rgba(37,99,235,0.18)"
      : tone === "warn"
      ? "rgba(245,158,11,0.18)"
      : tone === "danger"
      ? "rgba(239,68,68,0.18)"
      : "rgba(17,24,39,0.08)";
  const fill =
    tone === "primary"
      ? "rgba(37,99,235,0.85)"
      : tone === "warn"
      ? "rgba(245,158,11,0.95)"
      : tone === "danger"
      ? "rgba(239,68,68,0.9)"
      : "rgba(17,24,39,0.6)";

  return (
    <div style={{ display: "grid", gridTemplateColumns: "140px 1fr 42px", gap: 10, alignItems: "center" }}>
      <div className="small" style={{ color: "rgba(17,24,39,0.75)" }}>{label}</div>
      <div style={{ height: 12, borderRadius: 999, background: bg, overflow: "hidden", border: "1px solid var(--border)" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: fill }} />
      </div>
      <div style={{ textAlign: "right", fontWeight: 700, fontSize: 12 }}>{value}</div>
    </div>
  );
}

const ROLE_MAP = {
  ADMIN: "ADMIN",
  QUALITY: "MANAGER",
  ENGINEER: "USER",
  VIEWER: "USER",
};

// PUBLIC_INTERFACE
export default function DashboardPage() {
  /** Dashboard overview with metrics and backend status. Uses live backend data. */
  const { user } = useAuth();
  const auth = useMemo(() => ({ user: user?.name || "frontend", role: ROLE_MAP[user?.role] || "USER" }), [user]);

  const [health, setHealth] = useState(null);
  const [info, setInfo] = useState(null);
  const [dash, setDash] = useState(null);

  const [defects, setDefects] = useState([]);
  const [loadErr, setLoadErr] = useState("");

  const bySeverity = useMemo(() => countBy(defects, "severity"), [defects]);
  const byStatus = useMemo(() => countBy(defects, "status"), [defects]);

  useEffect(() => {
    api.health().then(setHealth).catch((e) => setHealth(`ERROR: ${e.message}`));
    api.info().then(setInfo).catch((e) => setInfo(`ERROR: ${e.message}`));

    let alive = true;
    setLoadErr("");

    Promise.all([
      api.dashboard({ auth }),
      api.listDefects({ page: 0, size: 10, auth }),
    ])
      .then(([d, recent]) => {
        if (!alive) return;
        setDash(d);
        setDefects(recent);
      })
      .catch((e) => alive && setLoadErr(e.message || String(e)));

    return () => {
      alive = false;
    };
  }, [auth.user, auth.role]);

  const maxSeverity = Math.max(1, ...Object.values(bySeverity));
  const maxStatus = Math.max(1, ...Object.values(byStatus));

  const openDefectsCount = dash?.openDefects ?? defects.filter((d) => d.status !== "CLOSED").length;
  const overdueActionsCount = dash?.overdueActions ?? 0;

  return (
    <div className="container">
      {loadErr ? (
        <div className="alert warn" style={{ marginBottom: 12 }}>
          Dashboard data load warning: {loadErr}
          <div className="small" style={{ marginTop: 6 }}>
            Note: Backend endpoints (except <code>/health</code>, <code>/api/info</code>) require headers <code>X-USER</code> and <code>X-ROLE</code>.
          </div>
        </div>
      ) : null}

      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>Defect trends, severity distribution, and action alerts.</p>
        </div>
      </div>

      <div className="grid cols-3">
        <div className="card card-pad">
          <div className="card-title"><strong>Open Defects</strong><span className="badge primary">Live</span></div>
          <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: "-0.04em" }}>
            {openDefectsCount}
          </div>
          <div className="small">Across all areas</div>
        </div>

        <div className="card card-pad">
          <div className="card-title"><strong>Overdue Actions</strong><span className={`badge ${overdueActionsCount > 0 ? "danger" : "success"}`}>{overdueActionsCount > 0 ? "Attention" : "OK"}</span></div>
          <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: "-0.04em" }}>
            {overdueActionsCount}
          </div>
          <div className="small">Due date passed & not closed</div>
        </div>

        <div className="card card-pad">
          <div className="card-title"><strong>API</strong><span className="badge">Backend</span></div>
          <div className="small">/health</div>
          <div style={{ marginTop: 6, fontWeight: 700, fontSize: 13 }}>{String(health ?? "…")}</div>
          <div className="small" style={{ marginTop: 10 }}>/api/info</div>
          <div style={{ marginTop: 6, fontWeight: 700, fontSize: 13 }}>{String(info ?? "…")}</div>
        </div>
      </div>

      <div className="grid cols-2" style={{ marginTop: 12 }}>
        <div className="card card-pad">
          <div className="card-title">
            <strong>Severity Distribution</strong>
            <span className="badge warn">Risk</span>
          </div>
          <div className="grid" style={{ gap: 8 }}>
            {Object.entries(bySeverity).length === 0 ? (
              <div className="small">No defects loaded yet.</div>
            ) : Object.entries(bySeverity).map(([k, v]) => (
              <BarRow
                key={k}
                label={k}
                value={v}
                max={maxSeverity}
                tone={k === "CRITICAL" ? "danger" : k === "HIGH" ? "warn" : "primary"}
              />
            ))}
          </div>
        </div>

        <div className="card card-pad">
          <div className="card-title">
            <strong>Status Breakdown</strong>
            <span className="badge primary">Flow</span>
          </div>
          <div className="grid" style={{ gap: 8 }}>
            {Object.entries(byStatus).length === 0 ? (
              <div className="small">No defects loaded yet.</div>
            ) : Object.entries(byStatus).map(([k, v]) => (
              <BarRow
                key={k}
                label={k}
                value={v}
                max={maxStatus}
                tone={k === "OPEN" ? "danger" : k === "IN_PROGRESS" ? "warn" : "primary"}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="card card-pad" style={{ marginTop: 12 }}>
        <div className="card-title"><strong>Recent Defects</strong><span className="badge">Live</span></div>
        <table className="table" aria-label="Recent defects table">
          <thead>
            <tr>
              <th style={{ width: 110 }}>ID</th>
              <th>Title</th>
              <th style={{ width: 120 }}>Severity</th>
              <th style={{ width: 140 }}>Status</th>
              <th style={{ width: 160 }}>Area</th>
              <th style={{ width: 160 }}>Reported</th>
            </tr>
          </thead>
          <tbody>
            {defects.map((d) => (
              <tr key={d.backendId ?? d.id}>
                <td style={{ fontWeight: 700 }}>{d.id}</td>
                <td>{d.title}</td>
                <td><span className={`badge ${d.severity === "CRITICAL" ? "danger" : d.severity === "HIGH" ? "warn" : "primary"}`}>{d.severity}</span></td>
                <td><span className="badge">{d.status}</span></td>
                <td>{d.area}</td>
                <td className="small">{new Date(d.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
            {defects.length === 0 ? (
              <tr><td colSpan={6} className="small">No defects found.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
