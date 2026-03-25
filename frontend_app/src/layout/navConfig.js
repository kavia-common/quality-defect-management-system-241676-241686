/**
 * Central navigation config (role-aware).
 * Roles: ADMIN, QUALITY, ENGINEER, VIEWER
 */

export const Roles = {
  ADMIN: "ADMIN",
  QUALITY: "QUALITY",
  ENGINEER: "ENGINEER",
  VIEWER: "VIEWER",
};

function can(role, allowed) {
  if (!allowed || allowed.length === 0) return true;
  return allowed.includes(role);
}

// PUBLIC_INTERFACE
export function getNavItems(role) {
  /** Returns sidebar navigation items filtered by role. */
  const items = [
    { to: "/", label: "Dashboard", icon: "📊", roles: [Roles.ADMIN, Roles.QUALITY, Roles.ENGINEER, Roles.VIEWER] },
    { to: "/defects", label: "Defects", icon: "🧩", roles: [Roles.ADMIN, Roles.QUALITY, Roles.ENGINEER, Roles.VIEWER] },
    { to: "/rca", label: "RCA (5 Whys)", icon: "🧠", roles: [Roles.ADMIN, Roles.QUALITY, Roles.ENGINEER] },
    { to: "/actions", label: "Corrective Actions", icon: "✅", roles: [Roles.ADMIN, Roles.QUALITY, Roles.ENGINEER] },
    { to: "/reports", label: "Reports & Export", icon: "🧾", roles: [Roles.ADMIN, Roles.QUALITY, Roles.VIEWER] },
    { to: "/users", label: "Users", icon: "👥", roles: [Roles.ADMIN] },
  ];

  return items.filter((i) => can(role, i.roles));
}
