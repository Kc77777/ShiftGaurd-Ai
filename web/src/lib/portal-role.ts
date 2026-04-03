export type PortalArea = "worker" | "staff";

export type ProfileRow = {
  id: string;
  organization_id: string | null;
  full_name: string | null;
  role: string | null;
};

export function mapProfileToPortalArea(role: string | null | undefined): PortalArea | null {
  if (!role) return null;
  const x = role.toLowerCase();
  if (x === "worker") return "worker";
  if (["coordinator", "manager", "admin", "org_admin", "supervisor"].includes(x)) return "staff";
  return null;
}

export function staffNavLabel(role: string | null | undefined): string {
  const x = (role ?? "").toLowerCase();
  if (x === "org_admin" || x === "admin") return "Admin";
  if (x === "coordinator") return "Coordinator";
  if (x === "supervisor" || x === "manager") return "Manager";
  return "Staff";
}

export function homePathForArea(area: PortalArea): string {
  return area === "worker" ? "/w/dashboard" : "/ops/dashboard";
}
