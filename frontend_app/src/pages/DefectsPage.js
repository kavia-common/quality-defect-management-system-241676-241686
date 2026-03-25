import React, { useEffect, useMemo, useState } from "react";
import { Modal } from "../components/Modal";
import { api } from "../api/client";
import { useAuth } from "../state/auth";

const severityOptions = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const statusOptions = ["OPEN", "IN_PROGRESS", "CLOSED"];

const ROLE_MAP = {
  ADMIN: "ADMIN",
  QUALITY: "MANAGER",
  ENGINEER: "USER",
  VIEWER: "USER",
};

function newDefectTemplate() {
  return {
    id: "",
    backendId: null,
    title: "",
    description: "",
    severity: "MEDIUM",
    status: "OPEN",
    area: "",
    reporter: "",
    createdAt: new Date().toISOString(),
  };
}

// PUBLIC_INTERFACE
export default function DefectsPage() {
  /** Defects management page using live backend. */
  const { user } = useAuth();
  const auth = useMemo(() => ({ user: user?.name || "frontend", role: ROLE_MAP[user?.role] || "USER" }), [user]);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [query, setQuery] = useState("");
  const [severity, setSeverity] = useState("");
  const [status, setStatus] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null); // backendId
  const [form, setForm] = useState(newDefectTemplate());

  const refresh = async () => {
    setLoading(true);
    setErr("");
    try {
      const list = await api.listDefects({ severity: severity || undefined, status: status || undefined, q: query || undefined, auth });
      setItems(list);
    } catch (e) {
      setErr(e.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-fetch on filter changes (simple + predictable, dataset is small for now)
  useEffect(() => {
    const t = setTimeout(() => refresh(), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, severity, status, auth.user, auth.role]);

  const filtered = useMemo(() => items, [items]);

  const openCreate = () => {
    setEditing(null);
    setForm(newDefectTemplate());
    setModalOpen(true);
  };

  const openEdit = (d) => {
    setEditing(d.backendId);
    setForm({ ...d });
    setModalOpen(true);
  };

  const save = async () => {
    if (!form.title.trim()) {
      alert("Title is required");
      return;
    }

    try {
      if (editing) {
        const updated = await api.updateDefect({ backendId: editing, defect: form, auth });
        setItems((prev) => prev.map((p) => (p.backendId === editing ? updated : p)));
      } else {
        const created = await api.createDefect({ defect: form, auth });
        setItems((prev) => [created, ...prev]);
      }
      setModalOpen(false);
    } catch (e) {
      alert(`Save failed: ${e.message || String(e)}`);
    }
  };

  const remove = async (backendId) => {
    if (!window.confirm("Delete this defect?")) return;
    try {
      await api.deleteDefect({ backendId, auth });
      setItems((prev) => prev.filter((d) => d.backendId !== backendId));
    } catch (e) {
      alert(`Delete failed: ${e.message || String(e)}`);
    }
  };

  return (
    <div className="container">
      {err ? (
        <div className="alert warn" style={{ marginBottom: 12 }}>
          Failed to load defects: {err}
          <div className="small" style={{ marginTop: 6 }}>
            Backend endpoints require headers <code>X-USER</code> and <code>X-ROLE</code>.
          </div>
        </div>
      ) : null}

      <div className="page-header">
        <div>
          <h1>Defects</h1>
          <p>Log defects, classify severity, and track status.</p>
        </div>
        <div className="toolbar">
          <button className="btn primary" onClick={openCreate}>New Defect</button>
        </div>
      </div>

      <div className="card card-pad">
        <div className="toolbar">
          <div className="field" style={{ flex: 1, minWidth: 240 }}>
            <label>Search</label>
            <input
              className="input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title/description…"
            />
          </div>

          <div className="field">
            <label>Severity</label>
            <select value={severity} onChange={(e) => setSeverity(e.target.value)}>
              <option value="">All</option>
              {severityOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="field">
            <label>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All</option>
              {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="field" style={{ minWidth: 160 }}>
            <label>&nbsp;</label>
            <button className="btn" onClick={() => { setQuery(""); setSeverity(""); setStatus(""); }}>Clear</button>
          </div>
        </div>

        <div style={{ marginTop: 10, overflowX: "auto" }}>
          <table className="table" aria-label="Defects table">
            <thead>
              <tr>
                <th style={{ width: 110 }}>ID</th>
                <th>Title</th>
                <th style={{ width: 120 }}>Severity</th>
                <th style={{ width: 140 }}>Status</th>
                <th style={{ width: 170 }}>Area</th>
                <th style={{ width: 170 }}>Reporter</th>
                <th style={{ width: 170 }}>Reported</th>
                <th style={{ width: 210 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="small">Loading…</td></tr>
              ) : filtered.map((d) => (
                <tr key={d.backendId ?? d.id}>
                  <td style={{ fontWeight: 800 }}>{d.id}</td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{d.title}</div>
                    <div className="small" style={{ marginTop: 2 }}>{d.description}</div>
                  </td>
                  <td><span className={`badge ${d.severity === "CRITICAL" ? "danger" : d.severity === "HIGH" ? "warn" : "primary"}`}>{d.severity}</span></td>
                  <td><span className="badge">{d.status}</span></td>
                  <td>{d.area}</td>
                  <td>{d.reporter}</td>
                  <td className="small">{new Date(d.createdAt).toLocaleString()}</td>
                  <td>
                    <div className="toolbar">
                      <button className="btn" onClick={() => openEdit(d)}>Edit</button>
                      <button className="btn danger" onClick={() => remove(d.backendId)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="small">No defects match the current filters.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? `Edit Defect ${form.id}` : "New Defect"}
        subtitle="Capture defect details. RCA & actions can be linked later."
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button className="btn" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn primary" onClick={save}>Save</button>
          </>
        }
      >
        <div className="grid cols-2">
          <div className="field">
            <label>Title *</label>
            <input className="input" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
          </div>
          <div className="field">
            <label>Area / Process</label>
            <input className="input" value={form.area} onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))} placeholder="e.g., Assembly, Finishing" />
          </div>
          <div className="field">
            <label>Severity</label>
            <select value={form.severity} onChange={(e) => setForm((p) => ({ ...p, severity: e.target.value }))}>
              {severityOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Status</label>
            <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
              {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Reporter</label>
            <input className="input" value={form.reporter} onChange={(e) => setForm((p) => ({ ...p, reporter: e.target.value }))} />
          </div>
          <div className="field">
            <label>Display ID (optional)</label>
            <input className="input" value={form.id} onChange={(e) => setForm((p) => ({ ...p, id: e.target.value }))} placeholder="e.g., D-10021" />
          </div>
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>Description</label>
            <textarea rows={4} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          </div>
        </div>
        <div className="small" style={{ marginTop: 10 }}>
          This page is now wired to backend <code>/api/defects</code>.
        </div>
      </Modal>
    </div>
  );
}
