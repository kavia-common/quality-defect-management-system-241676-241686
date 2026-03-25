import React, { useMemo, useState } from "react";
import { Modal } from "../components/Modal";
import { seedUsers } from "../utils/demoData";
import { Roles } from "../layout/navConfig";
import { useAuth } from "../state/auth";

function template() {
  return { id: `U-${Math.floor(10 + Math.random() * 90)}`, name: "", email: "", role: Roles.VIEWER, active: true };
}

// PUBLIC_INTERFACE
export default function UsersPage() {
  /** Users & role management (UI only; backend integration pending). */
  const { user } = useAuth();
  const [items, setItems] = useState(() => seedUsers());
  const [query, setQuery] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(template());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((u) => {
      if (!q) return true;
      return (
        u.id.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [items, query]);

  const openCreate = () => {
    setEditing(null);
    setForm(template());
    setModalOpen(true);
  };

  const openEdit = (u) => {
    setEditing(u.id);
    setForm({ ...u });
    setModalOpen(true);
  };

  const save = () => {
    if (!form.name.trim()) return alert("Name is required");
    if (!form.email.trim()) return alert("Email is required");
    setItems((prev) => {
      if (editing) return prev.map((p) => (p.id === editing ? { ...form } : p));
      return [{ ...form }, ...prev];
    });
    setModalOpen(false);
  };

  const toggleActive = (id) => setItems((prev) => prev.map((u) => (u.id === id ? { ...u, active: !u.active } : u)));

  if (user.role !== Roles.ADMIN) {
    return (
      <div className="container">
        <div className="alert warn">
          This page is visible only to <strong>ADMIN</strong>. Switch role in the topbar to view.
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Users</h1>
          <p>Manage users and enforce role-based access.</p>
        </div>
        <div className="toolbar">
          <button className="btn primary" onClick={openCreate}>New User</button>
        </div>
      </div>

      <div className="card card-pad">
        <div className="toolbar">
          <div className="field" style={{ flex: 1, minWidth: 240 }}>
            <label>Search</label>
            <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, email, role…" />
          </div>
          <div className="field" style={{ minWidth: 160 }}>
            <label>&nbsp;</label>
            <button className="btn" onClick={() => setQuery("")}>Clear</button>
          </div>
        </div>

        <div style={{ marginTop: 10, overflowX: "auto" }}>
          <table className="table" aria-label="Users table">
            <thead>
              <tr>
                <th style={{ width: 90 }}>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th style={{ width: 140 }}>Role</th>
                <th style={{ width: 140 }}>Status</th>
                <th style={{ width: 220 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 800 }}>{u.id}</td>
                  <td style={{ fontWeight: 700 }}>{u.name}</td>
                  <td>{u.email}</td>
                  <td><span className="badge primary">{u.role}</span></td>
                  <td><span className={`badge ${u.active ? "success" : "danger"}`}>{u.active ? "Active" : "Disabled"}</span></td>
                  <td>
                    <div className="toolbar">
                      <button className="btn" onClick={() => openEdit(u)}>Edit</button>
                      <button className="btn secondary" onClick={() => toggleActive(u.id)}>{u.active ? "Disable" : "Enable"}</button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="small">No users found.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? `Edit User ${editing}` : "New User"}
        subtitle="Assign roles to control access to features."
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
            <label>Name *</label>
            <input className="input" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
          </div>
          <div className="field">
            <label>Email *</label>
            <input className="input" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
          </div>
          <div className="field">
            <label>Role</label>
            <select value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}>
              {Object.values(Roles).map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Status</label>
            <select value={form.active ? "active" : "disabled"} onChange={(e) => setForm((p) => ({ ...p, active: e.target.value === "active" }))}>
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>
          <div className="field">
            <label>User ID</label>
            <input className="input" value={form.id} onChange={(e) => setForm((p) => ({ ...p, id: e.target.value }))} />
          </div>
        </div>

        <div className="small" style={{ marginTop: 10 }}>
          Backend wiring: will connect to <code>/api/users</code> once backend endpoints are available.
        </div>
      </Modal>
    </div>
  );
}
