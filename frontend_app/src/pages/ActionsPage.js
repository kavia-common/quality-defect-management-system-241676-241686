import React, { useMemo, useState } from "react";
import { Modal } from "../components/Modal";
import { seedActions, seedDefects, statusOptions } from "../utils/demoData";

function template() {
  return {
    id: `A-${Math.floor(100 + Math.random() * 899)}`,
    defectId: "",
    title: "",
    owner: "",
    dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString().slice(0, 10),
    status: "OPEN",
  };
}

// PUBLIC_INTERFACE
export default function ActionsPage() {
  /** Corrective actions management page. */
  const defects = useMemo(() => seedDefects(), []);
  const [items, setItems] = useState(() => seedActions());
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [defectId, setDefectId] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(template());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((a) => (status ? a.status === status : true))
      .filter((a) => (defectId ? a.defectId === defectId : true))
      .filter((a) => {
        if (!q) return true;
        return (
          a.id.toLowerCase().includes(q) ||
          (a.defectId || "").toLowerCase().includes(q) ||
          a.title.toLowerCase().includes(q) ||
          (a.owner || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.dueDate > b.dueDate ? 1 : -1));
  }, [items, query, status, defectId]);

  const overdueCount = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return items.filter((a) => a.status !== "CLOSED" && a.dueDate < today).length;
  }, [items]);

  const openCreate = () => {
    setEditing(null);
    setForm(template());
    setModalOpen(true);
  };

  const openEdit = (a) => {
    setEditing(a.id);
    setForm({ ...a });
    setModalOpen(true);
  };

  const save = () => {
    if (!form.title.trim()) return alert("Title is required");
    if (!form.defectId) return alert("Defect ID is required");
    setItems((prev) => {
      if (editing) return prev.map((p) => (p.id === editing ? { ...form } : p));
      return [{ ...form }, ...prev];
    });
    setModalOpen(false);
  };

  const remove = (id) => {
    if (!window.confirm("Delete this action?")) return;
    setItems((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Corrective Actions</h1>
          <p>Assign responsibilities, due dates, and track completion.</p>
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
            <select value={defectId} onChange={(e) => setDefectId(e.target.value)}>
              <option value="">All</option>
              {defects.map((d) => <option key={d.id} value={d.id}>{d.id}</option>)}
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
            <button className="btn" onClick={() => { setQuery(""); setDefectId(""); setStatus(""); }}>Clear</button>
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
              {filtered.map((a) => {
                const today = new Date().toISOString().slice(0, 10);
                const isOverdue = a.status !== "CLOSED" && a.dueDate < today;
                return (
                  <tr key={a.id}>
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
                        <button className="btn danger" onClick={() => remove(a.id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="small">No actions match the current filters.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? `Edit Action ${editing}` : "New Corrective Action"}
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
            <select value={form.defectId} onChange={(e) => setForm((p) => ({ ...p, defectId: e.target.value }))}>
              <option value="">Select…</option>
              {defects.map((d) => <option key={d.id} value={d.id}>{d.id} — {d.title}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Action ID</label>
            <input className="input" value={form.id} onChange={(e) => setForm((p) => ({ ...p, id: e.target.value }))} />
          </div>

          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>Title *</label>
            <input className="input" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
          </div>

          <div className="field">
            <label>Owner</label>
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
        </div>

        <div className="small" style={{ marginTop: 10 }}>
          Backend wiring: will connect to <code>/api/corrective-actions</code> once backend endpoints are available.
        </div>
      </Modal>
    </div>
  );
}
