import React, { useMemo, useState } from "react";
import { Modal } from "../components/Modal";
import { seedDefects, seedRcas } from "../utils/demoData";

function template() {
  return {
    id: `R-${Math.floor(1000 + Math.random() * 8999)}`,
    defectId: "",
    why1: "",
    why2: "",
    why3: "",
    why4: "",
    why5: "",
    rootCause: "",
  };
}

// PUBLIC_INTERFACE
export default function RcaPage() {
  /** Root Cause Analysis page using 5 Whys structure. */
  const defects = useMemo(() => seedDefects(), []);
  const [items, setItems] = useState(() => seedRcas());
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(template());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((r) => {
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        (r.defectId || "").toLowerCase().includes(q) ||
        (r.rootCause || "").toLowerCase().includes(q)
      );
    });
  }, [items, query]);

  const openCreate = () => {
    setEditing(null);
    setForm(template());
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditing(r.id);
    setForm({ ...r });
    setModalOpen(true);
  };

  const save = () => {
    if (!form.defectId) {
      alert("Defect ID is required to link RCA.");
      return;
    }
    setItems((prev) => {
      if (editing) return prev.map((p) => (p.id === editing ? { ...form } : p));
      return [{ ...form }, ...prev];
    });
    setModalOpen(false);
  };

  const remove = (id) => {
    if (!window.confirm("Delete this RCA?")) return;
    setItems((prev) => prev.filter((r) => r.id !== id));
  };

  const defectTitle = (id) => defects.find((d) => d.id === id)?.title || "Unknown defect";

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>RCA (5 Whys)</h1>
          <p>Document root cause consistently and link to a defect.</p>
        </div>
        <div className="toolbar">
          <button className="btn primary" onClick={openCreate}>New RCA</button>
        </div>
      </div>

      <div className="card card-pad">
        <div className="toolbar">
          <div className="field" style={{ flex: 1, minWidth: 240 }}>
            <label>Search</label>
            <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by RCA ID, defect ID, root cause…" />
          </div>
          <div className="field" style={{ minWidth: 160 }}>
            <label>&nbsp;</label>
            <button className="btn" onClick={() => setQuery("")}>Clear</button>
          </div>
        </div>

        <div style={{ marginTop: 10, overflowX: "auto" }}>
          <table className="table" aria-label="RCA table">
            <thead>
              <tr>
                <th style={{ width: 110 }}>RCA</th>
                <th style={{ width: 120 }}>Defect</th>
                <th>Root Cause</th>
                <th style={{ width: 210 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 800 }}>{r.id}</td>
                  <td>
                    <div style={{ fontWeight: 800 }}>{r.defectId}</div>
                    <div className="small">{defectTitle(r.defectId)}</div>
                  </td>
                  <td>{r.rootCause}</td>
                  <td>
                    <div className="toolbar">
                      <button className="btn" onClick={() => openEdit(r)}>Edit</button>
                      <button className="btn danger" onClick={() => remove(r.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr><td colSpan={4} className="small">No RCA records found.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? `Edit RCA ${editing}` : "New RCA"}
        subtitle="Use the 5 Whys to converge on a single actionable root cause."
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
            <label>Defect ID *</label>
            <select value={form.defectId} onChange={(e) => setForm((p) => ({ ...p, defectId: e.target.value }))}>
              <option value="">Select…</option>
              {defects.map((d) => <option key={d.id} value={d.id}>{d.id} — {d.title}</option>)}
            </select>
          </div>
          <div className="field">
            <label>RCA ID</label>
            <input className="input" value={form.id} onChange={(e) => setForm((p) => ({ ...p, id: e.target.value }))} />
          </div>

          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>Why 1</label>
            <input className="input" value={form.why1} onChange={(e) => setForm((p) => ({ ...p, why1: e.target.value }))} />
          </div>
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>Why 2</label>
            <input className="input" value={form.why2} onChange={(e) => setForm((p) => ({ ...p, why2: e.target.value }))} />
          </div>
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>Why 3</label>
            <input className="input" value={form.why3} onChange={(e) => setForm((p) => ({ ...p, why3: e.target.value }))} />
          </div>
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>Why 4</label>
            <input className="input" value={form.why4} onChange={(e) => setForm((p) => ({ ...p, why4: e.target.value }))} />
          </div>
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>Why 5</label>
            <input className="input" value={form.why5} onChange={(e) => setForm((p) => ({ ...p, why5: e.target.value }))} />
          </div>
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>Root Cause (final)</label>
            <textarea rows={3} value={form.rootCause} onChange={(e) => setForm((p) => ({ ...p, rootCause: e.target.value }))} />
          </div>
        </div>
        <div className="small" style={{ marginTop: 10 }}>
          Backend wiring: will connect to <code>/api/rca</code> once backend endpoints are available.
        </div>
      </Modal>
    </div>
  );
}
