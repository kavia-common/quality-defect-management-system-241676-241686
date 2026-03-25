import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../state/auth";

const ROLE_MAP = {
  ADMIN: "ADMIN",
  QUALITY: "MANAGER",
  ENGINEER: "USER",
  VIEWER: "USER",
};

function toCsv(rows, headers) {
  const escape = (v) => `"${String(v ?? "").replaceAll('"', '""')}"`;
  const lines = [
    headers.map(escape).join(","),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(",")),
  ];
  return lines.join("\n");
}

function download(filename, content, type = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// PUBLIC_INTERFACE
export default function ReportsPage() {
  /** Reports & export page: backend PDF export + client-side CSV exports. */
  const { user } = useAuth();
  const auth = useMemo(() => ({ user: user?.name || "frontend", role: ROLE_MAP[user?.role] || "USER" }), [user]);

  const [exportType, setExportType] = useState("defects");
  const [defects, setDefects] = useState([]);
  const [actions, setActions] = useState([]);
  const [dash, setDash] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    setErr("");
    Promise.all([
      api.listDefects({ page: 0, size: 500, auth }),
      api.listActions({ page: 0, size: 500, auth }),
      api.dashboard({ auth }),
    ])
      .then(([d, a, db]) => {
        if (!alive) return;
        setDefects(d);
        setActions(a);
        setDash(db);
      })
      .catch((e) => alive && setErr(e.message || String(e)));

    return () => { alive = false; };
  }, [auth.user, auth.role]);

  const exportCsv = () => {
    if (exportType === "defects") {
      const headers = ["id", "title", "severity", "status", "area", "reporter", "createdAt", "description"];
      download(`qdms_defects_${new Date().toISOString().slice(0, 10)}.csv`, toCsv(defects, headers));
    } else if (exportType === "actions") {
      const headers = ["id", "defectId", "title", "owner", "dueDate", "status", "notes"];
      download(`qdms_actions_${new Date().toISOString().slice(0, 10)}.csv`, toCsv(actions, headers));
    } else {
      alert("RCA CSV export is available from the RCA page data load; backend currently exports PDF for defects/actions.");
    }
  };

  const exportPdf = async () => {
    try {
      // Backend restricts export to MANAGER/ADMIN.
      const blob = await api.exportPdf({ auth: { user: auth.user, role: auth.role === "ADMIN" ? "ADMIN" : "MANAGER" } });
      downloadBlob(`quality-defect-report_${new Date().toISOString().slice(0, 10)}.pdf`, blob);
    } catch (e) {
      alert(`PDF export failed: ${e.message || String(e)}\n\nRequires X-ROLE MANAGER or ADMIN.`);
    }
  };

  return (
    <div className="container">
      {err ? (
        <div className="alert warn" style={{ marginBottom: 12 }}>
          Failed to load report data: {err}
        </div>
      ) : null}

      <div className="page-header">
        <div>
          <h1>Reports & Export</h1>
          <p>Generate audit-ready exports (backend PDF) and CSV downloads.</p>
        </div>
      </div>

      <div className="grid cols-2">
        <div className="card card-pad">
          <div className="card-title">
            <strong>Export (CSV)</strong>
            <span className="badge primary">Client-side</span>
          </div>

          <div className="grid" style={{ gap: 10 }}>
            <div className="field">
              <label>Dataset</label>
              <select value={exportType} onChange={(e) => setExportType(e.target.value)}>
                <option value="defects">Defects</option>
                <option value="actions">Corrective Actions</option>
                <option value="rca">RCA (5 Whys)</option>
              </select>
            </div>

            <div className="toolbar">
              <button className="btn primary" onClick={exportCsv}>Download CSV</button>
              <span className="small">Uses currently loaded records.</span>
            </div>
          </div>
        </div>

        <div className="card card-pad">
          <div className="card-title">
            <strong>Export (PDF)</strong>
            <span className="badge">/api/export/pdf</span>
          </div>
          <div className="small">
            Backend-generated PDF for audit readiness (defects + corrective actions summary).
          </div>
          <div className="toolbar" style={{ marginTop: 10 }}>
            <button className="btn secondary" onClick={exportPdf}>Download PDF</button>
            <span className="small">Requires MANAGER/ADMIN role.</span>
          </div>
          <div className="small" style={{ marginTop: 10 }}>
            API base URL via <code>REACT_APP_API_BASE_URL</code> (optional). In dev, CRA proxy forwards to <code>http://localhost:8080</code>.
          </div>
        </div>
      </div>

      <div className="card card-pad" style={{ marginTop: 12 }}>
        <div className="card-title"><strong>Summary</strong><span className="badge warn">Live</span></div>
        <div className="grid cols-3">
          <div>
            <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.04em" }}>{dash?.totalDefects ?? defects.length}</div>
            <div className="small">Defects</div>
          </div>
          <div>
            <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.04em" }}>{dash?.openDefects ?? defects.filter((d) => d.status !== "CLOSED").length}</div>
            <div className="small">Open defects</div>
          </div>
          <div>
            <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.04em" }}>{dash?.overdueActions ?? 0}</div>
            <div className="small">Overdue actions</div>
          </div>
        </div>
      </div>
    </div>
  );
}
