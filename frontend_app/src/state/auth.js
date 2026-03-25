import React, { createContext, useContext, useMemo, useState } from "react";

const AuthContext = createContext(null);

const STORAGE_KEY = "qdms_auth_state_v1";

function loadInitial() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return { user: { name: "Quality User", role: "QUALITY" } };
}

// PUBLIC_INTERFACE
export function AuthProvider({ children }) {
  /** Provides current user + role and allows switching role for demo/testing. */
  const [state, setState] = useState(loadInitial);

  const value = useMemo(() => {
    const setRole = (role) => {
      setState((prev) => {
        const next = { ...prev, user: { ...prev.user, role } };
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    };

    const setName = (name) => {
      setState((prev) => {
        const next = { ...prev, user: { ...prev.user, name } };
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    };

    return { ...state, setRole, setName };
  }, [state]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// PUBLIC_INTERFACE
export function useAuth() {
  /** Hook to access auth state (user, role) and mutators. */
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
