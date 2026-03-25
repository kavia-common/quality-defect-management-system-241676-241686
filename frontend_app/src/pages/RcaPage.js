import React, { useEffect, useMemo, useState } from "react";
import { Modal } from "../components/Modal";
import { api } from "../api/client";
import { useAuth } from "../state/auth";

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
  /** Root Cause Analysis page using backend RCA per defect. */
  const { user } = useAuth();
  const auth = useMemo(() => ({ user: user?.name || "frontend", role: ROLE_MAP[user?.role] || "USER" }), [user]);

  const [defects, setDefects] = useState([]);
  const [items, setItems] = useState([]); // local view of RCAs for loaded defects
  const [query, setQuery] = useState("");

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDefectBackendId, setEditingDefectBackendId] = useState(null);
  const [form, setForm] = useState(template());

  const refreshDefects = async () => {
    setLoading(true);
    setErr("");
    try {
      const list = await api.listDefects({ page: 0, size: 50, auth });
      setDefects(list);
      // Load RCAs best-effort for those defects (RCA may not exist -> 404)
      const results = await Promise.all(
        list.map((d) =>
          api.getRcaByDefect({ defectBackendId: d.backendId, auth })
            .then((r) => ({ ok: true, r }))
            .catch(() => ({ ok: false }))
        )
      );
      setItems(results.filter((x) => x.ok).map((x) => x.r));
    } catch (e) {
      setErr(e.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshDefects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.user, auth.role]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((r) => {
      return (
        (r.id || "").toLowerCase().includes(q) ||
        (r.defectId || "").toLowerCase().includes(q) ||
        (r.rootCause || "").toLowerCase().includes(q)
      );
    });
  }, [items, query]);

  const openCreate = () => {
    setEditingDefectBackendId(null);
    setForm(template());
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditingDefectBackendId(r.defectBackendId);
    setForm({ ...template(), ...r });
    setModalOpen(true);
  };

  const save = async () => {
    const defectBackendId =
      form.defectBackendId ??
      (typeof form.defectId === "string" && form.defectId.startsWith("D-") ? Number(form.defectId.slice(2)) : null);

    if (!defectBackendId) {
      alert("Defect ID is required to link RCA.");
      return;
    }

    try {
      const saved = await api.upsertRcaByDefect({ defectBackendId, rca: { ...form, defectBackendId }, auth });
      setItems((prev) => {
        const idx = prev.findIndex((p) => p.defectBackendId === defectBackendId);
        if (idx >= 0) return prev.map((p) => (p.defectBackendId === defectBackendId ? saved : p));
        return [saved, ...prev];
      });
      setModalOpen(false);
    } catch (e) {
      alert(`Save failed: ${e.message || String(e)}`);
    }
  };

  const remove = async (defectBackendId) => {
    if (!window.confirm("Delete this RCA?")) return;
    try {
      await api.deleteRcaByDefect({ defectBackendId, auth });
      setItems((prev) => prev.filter((r) => r.defectBackendId !== defectBackendId));
    } catch (e) {
      alert(`Delete failed: ${e.message || String(e)}`);
    }
  };

  const defectTitle = (defectBackendId) => defects.find((d) => d.backendId === defectBackendId)?.title || "Unknown defect";

  return (
    <div className="container">
      {err ? (
        <div className="alert warn" style={{ marginBottom: 12 }}>
          Failed to load RCA data: {err}
          <div className="small" style={{ marginTop: 6 }}>
            Backend endpoints require headers <code>X-USER</code> and <code>X-ROLE</code>.
          </div>
        </div>
      ) : null}

      <div className="page-header">
        <div>
          <h1>RCA (5 Whys)</h1>
          <p>Document root cause consistently and link to a defect.</p>
        </div>
        <div className="toolbar">
          <button className="btn" onClick={refreshDefects}>Refresh</button>
          <button className="btn primary" onClick={openCreate}>New RCA</button>
        </div>
      </div>

      <div className="card card-pad">
        <div className="toolbar">
          <div className="field" style={{ flex: 1, minWidth: 240 }}>
            <label>Search</label>
            <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by defect ID, root cause…" />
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
              {loading ? (
                <tr><td colSpan={4} className="small">Loading…</td></tr>
              ) : filtered.map((r) => (
                <tr key={r.defectBackendId ?? r.backendId ?? r.id}>
                  <td style={{ fontWeight: 800 }}>{r.id}</td>
                  <td>
                    <div style={{ fontWeight: 800 }}>{r.defectId}</div>
                    <div className="small">{defectTitle(r.defectBackendId)}</div>
                  </td>
                  <td>{r.rootCause}</td>
                  <td>
                    <div className="toolbar">
                      <button className="btn" onClick={() => openEdit(r)}>Edit</button>
                      <button className="btn danger" onClick={() => remove(r.defectBackendId)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 ? (
                <tr><td colSpan={4} className="small">No RCA records found.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editingDefectBackendId ? `Edit RCA for D-${editingDefectBackendId}` : "New RCA"}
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
            <label>RCA ID (display)</label>
            <input className="input" value={form.id} onChange={(e) => setForm((p) => ({ ...p, id: e.target.value }))} placeholder="e.g., R-9001" />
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
          This page is now wired to backend <code>/api/rca/defect/&lt;defectId&gt;</code>.
        </div>
      </Modal>
    </div>
  );
}
