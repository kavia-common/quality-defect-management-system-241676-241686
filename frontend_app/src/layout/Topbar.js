import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../api/client";
import { Roles } from "./navConfig";
import { useAuth } from "../state/auth";

const routeMeta = [
  { prefix: "/", title: "Dashboard", subtitle: "Trends, severity distribution, and overdue alerts" },
  { prefix: "/defects", title: "Defects", subtitle: "Log, classify, search and track defects" },
  { prefix: "/rca", title: "RCA (5 Whys)", subtitle: "Structured root cause analysis linked to defects" },
  { prefix: "/actions", title: "Corrective Actions", subtitle: "Assign owners, due dates, and track completion" },
  { prefix: "/reports", title: "Reports & Export", subtitle: "Audit-ready exports and summaries" },
  { prefix: "/users", title: "Users", subtitle: "Manage roles and access" },
];

function getMeta(pathname) {
  const found = routeMeta
    .slice()
    .sort((a, b) => b.prefix.length - a.prefix.length)
    .find((m) => pathname === m.prefix || pathname.startsWith(`${m.prefix}/`));
  return found || { title: "QDMS", subtitle: "Quality Defect Management System" };
}

// PUBLIC_INTERFACE
export function Topbar() {
  /** Sticky topbar showing current page context, backend status, and role switch (local demo). */
  const loc = useLocation();
  const meta = useMemo(() => getMeta(loc.pathname), [loc.pathname]);

  const { user, setRole } = useAuth();
  const [backendOk, setBackendOk] = useState(null);

  useEffect(() => {
    let alive = true;
    api.health()
      .then(() => alive && setBackendOk(true))
      .catch(() => alive && setBackendOk(false));
    return () => { alive = false; };
  }, [loc.pathname]);

  return (
    <header className="topbar">
      <div className="topbar-title">
        <strong>{meta.title}</strong>
        <span>{meta.subtitle}</span>
      </div>

      <div className="topbar-actions">
        <span className="pill" title="Backend connectivity">
          <span
            className={`badge ${backendOk === true ? "success" : backendOk === false ? "danger" : ""}`}
          >
            {backendOk === null ? "Checking API…" : backendOk ? "API: Online" : "API: Offline"}
          </span>
        </span>

        <span className="pill" title="Role-aware navigation (local demo)">
          <span className="small" style={{ color: "rgba(17,24,39,0.75)" }}>Role</span>
          <select
            value={user.role}
            onChange={(e) => setRole(e.target.value)}
            aria-label="Select role"
          >
            {Object.values(Roles).map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </span>
      </div>
    </header>
  );
}
