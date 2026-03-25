import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import { AuthProvider } from "./state/auth";
import { AppShell } from "./layout/AppShell";

import DashboardPage from "./pages/DashboardPage";
import DefectsPage from "./pages/DefectsPage";
import RcaPage from "./pages/RcaPage";
import ActionsPage from "./pages/ActionsPage";
import UsersPage from "./pages/UsersPage";
import ReportsPage from "./pages/ReportsPage";

// PUBLIC_INTERFACE
function App() {
  /** Main React entry: provides routing, layout shell, and auth context. */
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/defects" element={<DefectsPage />} />
            <Route path="/rca" element={<RcaPage />} />
            <Route path="/actions" element={<ActionsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
