import React, { useMemo, useState } from "react";
import { seedActions, seedDefects, seedRcas } from "../utils/demoData";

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

// PUBLIC_INTERFACE
export default function ReportsPage() {
  /** Reports & export page (CSV export in frontend; backend export endpoint can replace later). */
  const defects = useMemo(() => seedDefects(), []);
  const actions = useMemo(() => seedActions(), []);
  const rcas = useMemo(() => seedRcas(), []);

  const [exportType, setExportType] = useState("defects");

  const exportNow = () => {
    if (exportType === "defects") {
      const headers = ["id", "title", "severity", "status", "area", "reporter", "createdAt", "description"];
      download(`qdms_defects_${new Date().toISOString().slice(0, 10)}.csv`, toCsv(defects, headers));
    } else if (exportType === "actions") {
      const headers = ["id", "defectId", "title", "owner", "dueDate", "status"];
      download(`qdms_actions_${new Date().toISOString().slice(0, 10)}.csv`, toCsv(actions, headers));
    } else {
      const headers = ["id", "defectId", "why1", "why2", "why3", "why4", "why5", "rootCause"];
      download(`qdms_rca_${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rcas, headers));
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Reports & Export</h1>
          <p>Generate audit-ready exports (CSV now; PDF/export endpoint can be added later).</p>
        </div>
      </div>

      <div className="grid cols-2">
        <div className="card card-pad">
          <div className="card-title">
            <strong>Export</strong>
            <span className="badge primary">CSV</span>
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
              <button className="btn primary" onClick={exportNow}>Download CSV</button>
              <span className="small">Contains currently-loaded records.</span>
            </div>
          </div>
        </div>

        <div className="card card-pad">
          <div className="card-title">
            <strong>Backend Export (planned)</strong>
            <span className="badge">/api/export</span>
          </div>
          <div className="small">
            Once backend supports it, this page should call an export endpoint to generate PDF reports for audit readiness.
          </div>
          <div className="small" style={{ marginTop: 10 }}>
            Environment-based API base URL: <code>REACT_APP_API_BASE_URL</code>
          </div>
        </div>
      </div>

      <div className="card card-pad" style={{ marginTop: 12 }}>
        <div className="card-title"><strong>Summary</strong><span className="badge warn">Demo data</span></div>
        <div className="grid cols-3">
          <div>
            <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.04em" }}>{defects.length}</div>
            <div className="small">Defects</div>
          </div>
          <div>
            <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.04em" }}>{rcas.length}</div>
            <div className="small">RCA records</div>
          </div>
          <div>
            <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.04em" }}>{actions.length}</div>
            <div className="small">Corrective actions</div>
          </div>
        </div>
      </div>
    </div>
  );
}
