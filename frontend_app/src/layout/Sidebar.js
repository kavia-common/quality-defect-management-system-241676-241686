import React from "react";
import { NavLink } from "react-router-dom";
import { getNavItems } from "./navConfig";
import { useAuth } from "../state/auth";

// PUBLIC_INTERFACE
export function Sidebar() {
  /** App sidebar navigation. */
  const { user } = useAuth();
  const items = getNavItems(user.role);

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true" />
        <div className="brand-title">
          <strong>QDMS</strong>
          <span>Quality Defect Management</span>
        </div>
      </div>

      <nav className="nav" aria-label="Primary">
        {items.map((it) => (
          <NavLink
            key={it.to}
            to={it.to}
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
            end={it.to === "/"}
          >
            <span className="nav-icon" aria-hidden="true">{it.icon}</span>
            <span>{it.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {user.name}
            </div>
            <div className="small">Role: {user.role}</div>
          </div>
          <span className="badge primary">Ocean</span>
        </div>
      </div>
    </aside>
  );
}
