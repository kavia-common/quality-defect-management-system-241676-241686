import React, { useEffect, useMemo, useState } from "react";
import { Modal } from "../components/Modal";
import { api } from "../api/client";
import { useAuth } from "../state/auth";

const statusOptions = ["OPEN", "IN_PROGRESS", "CLOSED"];

const ROLE_MAP = {
  ADMIN: "ADMIN",
  QUALITY: "MANAGER",
  ENGINEER: "USER",
  VIEWER: "USER",
};

function template() {
  return {
    id: "",
    backendId: null,
    defectId: "",
    defectBackendId: null,
    title: "",
    owner: "",
    dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString().slice(0, 10),
    status: "OPEN",
    notes: "",
  };
}

// PUBLIC_INTERFACE
export default function ActionsPage() {
  /** Corrective actions management page using live backend. */
  const { user } = useAuth();
  const auth = useMemo(() => ({ user: user?.name || "frontend", role: ROLE_MAP[user?.role] || "USER" }), [user]);

  const [defects, setDefects] = useState([]);
  const [items, setItems] = useState([]);

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [defectBackendId, setDefectBackendId] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null); // backendId
  const [form, setForm] = useState(template());

  const refresh = async () => {
    setLoading(true);
    setErr("");
    try {
      const [defectList, actionList] = await Promise.all([
        api.listDefects({ page: 0, size: 100, auth }),
        api.listActions({
          defectBackendId: defectBackendId ? Number(defectBackendId) : undefined,
          status: status || undefined,
          page: 0,
          size: 100,
          auth,
        }),
      ]);
      setDefects(defectList);
      setItems(actionList);
    } catch (e) {
      setErr(e.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.user, auth.role]);

  useEffect(() => {
    const t = setTimeout(() => refresh(), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, defectBackendId, auth.user, auth.role]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((a) => {
        if (!q) return true;
        return (
          (a.id || "").toLowerCase().includes(q) ||
          (a.defectId || "").toLowerCase().includes(q) ||
          (a.title || "").toLowerCase().includes(q) ||
          (a.owner || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => ((a.dueDate || "") > (b.dueDate || "") ? 1 : -1));
  }, [items, query]);

  const overdueCount = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return items.filter((a) => a.status !== "CLOSED" && (a.dueDate || "") < today).length;
  }, [items]);

  const openCreate = () => {
    setEditing(null);
    setForm(template());
    setModalOpen(true);
  };

  const openEdit = (a) => {
    setEditing(a.backendId);
    setForm({ ...template(), ...a });
    setModalOpen(true);
  };

  const save = async () => {
    if (!form.title.trim()) return alert("Title is required");
    if (!form.defectBackendId && !form.defectId) return alert("Defect is required");

    try {
      if (editing) {
        const updated = await api.updateAction({ backendId: editing, action: form, auth });
        setItems((prev) => prev.map((p) => (p.backendId === editing ? updated : p)));
      } else {
        const created = await api.createAction({ action: form, auth });
        setItems((prev) => [created, ...prev]);
      }
      setModalOpen(false);
    } catch (e) {
      alert(`Save failed: ${e.message || String(e)}`);
    }
  };

  const remove = async (backendId) => {
    if (!window.confirm("Delete this action?")) return;
    try {
      await api.deleteAction({ backendId, auth });
      setItems((prev) => prev.filter((a) => a.backendId !== backendId));
    } catch (e) {
      alert(`Delete failed: ${e.message || String(e)}`);
    }
  };

  return (
    <div className="container">
      {err ? (
        <div className="alert warn" style={{ marginBottom: 12 }}>
          Failed to load corrective actions: {err}
          <div className="small" style={{ marginTop: 6 }}>
            Backend endpoints require headers <code>X-USER</code> and <code>X-ROLE</code>.
          </div>
        </div>
      ) : null}

      <div className="page-header">
        <div>
          <h1>Corrective Actions</h1>
          <p>Assign owners, due dates, and track completion.</p>
        </div>
        <div className="toolbar">
          <span className={`badge ${overdueCount > 0 ? "danger" : "success"}`}>
            Overdue: {overdueCount}
          </span>
          <button className="btn primary" onClick={openCreate}>New Action</button>
        </div>
      </div>

      <div className="card card-pad">
        <div className="toolbar">
          <div className="field" style={{ flex: 1, minWidth: 240 }}>
            <label>Search</label>
            <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by ID, defect ID, title, owner…" />
          </div>

          <div className="field">
            <label>Defect</label>
            <select value={defectBackendId} onChange={(e) => setDefectBackendId(e.target.value)}>
              <option value="">All</option>
              {defects.map((d) => <option key={d.backendId} value={d.backendId}>{d.id}</option>)}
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
            <button className="btn" onClick={() => { setQuery(""); setDefectBackendId(""); setStatus(""); }}>Clear</button>
          </div>
        </div>

        <div style={{ marginTop: 10, overflowX: "auto" }}>
          <table className="table" aria-label="Corrective actions table">
            <thead>
              <tr>
                <th style={{ width: 110 }}>ID</th>
                <th>Action</th>
                <th style={{ width: 120 }}>Defect</th>
                <th style={{ width: 160 }}>Owner</th>
                <th style={{ width: 140 }}>Due</th>
                <th style={{ width: 140 }}>Status</th>
                <th style={{ width: 210 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="small">Loading…</td></tr>
              ) : filtered.map((a) => {
                const today = new Date().toISOString().slice(0, 10);
                const isOverdue = a.status !== "CLOSED" && (a.dueDate || "") < today;
                return (
                  <tr key={a.backendId ?? a.id}>
                    <td style={{ fontWeight: 800 }}>{a.id}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{a.title}</div>
                      {isOverdue ? <div className="small" style={{ color: "var(--danger)" }}>Overdue</div> : <div className="small">On track</div>}
                    </td>
                    <td style={{ fontWeight: 800 }}>{a.defectId}</td>
                    <td>{a.owner}</td>
                    <td className="small">{a.dueDate}</td>
                    <td><span className={`badge ${a.status === "OPEN" ? "danger" : a.status === "IN_PROGRESS" ? "warn" : "success"}`}>{a.status}</span></td>
                    <td>
                      <div className="toolbar">
                        <button className="btn" onClick={() => openEdit(a)}>Edit</button>
                        <button className="btn danger" onClick={() => remove(a.backendId)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && filtered.length === 0 ? (
                <tr><td colSpan={7} className="small">No actions match the current filters.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? `Edit Action ${form.id}` : "New Corrective Action"}
        subtitle="Tie actions to defects for audit-ready traceability."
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
            <label>Defect *</label>
            <select
              value={form.defectBackendId ?? ""}
              onChange={(e) => {
                const v = e.target.value ? Number(e.target.value) : null;
                setForm((p) => ({ ...p, defectBackendId: v, defectId: v ? `D-${v}` : "" }));
              }}
            >
              <option value="">Select…</option>
              {defects.map((d) => <option key={d.backendId} value={d.backendId}>{d.id} — {d.title}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Action ID (display)</label>
            <input className="input" value={form.id} onChange={(e) => setForm((p) => ({ ...p, id: e.target.value }))} placeholder="e.g., A-501" />
          </div>

          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>Title *</label>
            <input className="input" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
          </div>

          <div className="field">
            <label>Owner (display)</label>
            <input className="input" value={form.owner} onChange={(e) => setForm((p) => ({ ...p, owner: e.target.value }))} placeholder="e.g., Process Engineer" />
          </div>

          <div className="field">
            <label>Due Date</label>
            <input className="input" type="date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} />
          </div>

          <div className="field">
            <label>Status</label>
            <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
              {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>Notes</label>
            <textarea rows={3} value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} />
          </div>
        </div>

        <div className="small" style={{ marginTop: 10 }}>
          This page is now wired to backend <code>/api/corrective-actions</code>.
        </div>
      </Modal>
    </div>
  );
}
