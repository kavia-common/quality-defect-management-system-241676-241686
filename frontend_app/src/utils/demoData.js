export const severityOptions = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
export const statusOptions = ["OPEN", "IN_PROGRESS", "CLOSED"];

export function seedDefects() {
  return [
    {
      id: "D-10021",
      title: "Paint blistering on panel edge",
      severity: "HIGH",
      status: "OPEN",
      area: "Finishing",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 28).toISOString(),
      reporter: "A. Singh",
      description: "Blisters observed after curing; edge has poor adhesion.",
    },
    {
      id: "D-10022",
      title: "Incorrect torque spec applied",
      severity: "CRITICAL",
      status: "IN_PROGRESS",
      area: "Assembly",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 54).toISOString(),
      reporter: "M. Chen",
      description: "Torque tool setting mismatch on station 4.",
    },
    {
      id: "D-10023",
      title: "Label misprint (batch code)",
      severity: "MEDIUM",
      status: "CLOSED",
      area: "Packaging",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
      reporter: "J. Perez",
      description: "Batch code truncated due to printer alignment drift.",
    },
  ];
}

export function seedActions() {
  return [
    {
      id: "A-501",
      defectId: "D-10022",
      title: "Calibrate torque tools and lock presets",
      owner: "Line Supervisor",
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString().slice(0, 10),
      status: "IN_PROGRESS",
    },
    {
      id: "A-502",
      defectId: "D-10021",
      title: "Review curing temperature profile and pretreatment",
      owner: "Process Engineer",
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 10).toISOString().slice(0, 10),
      status: "OPEN",
    },
  ];
}

export function seedUsers() {
  return [
    { id: "U-1", name: "Admin User", email: "admin@example.com", role: "ADMIN", active: true },
    { id: "U-2", name: "Quality Lead", email: "quality@example.com", role: "QUALITY", active: true },
    { id: "U-3", name: "Manufacturing Eng", email: "eng@example.com", role: "ENGINEER", active: true },
    { id: "U-4", name: "Viewer", email: "viewer@example.com", role: "VIEWER", active: true },
  ];
}

export function seedRcas() {
  return [
    {
      id: "R-9001",
      defectId: "D-10021",
      why1: "Adhesion failed at edge",
      why2: "Pretreatment coverage incomplete",
      why3: "Nozzle clogged intermittently",
      why4: "Maintenance interval exceeded",
      why5: "No preventive schedule enforcement",
      rootCause: "Preventive maintenance process gap causing intermittent pretreatment failure.",
    },
  ];
}
