import type { ShiftEmbeddedClient } from "@/lib/services/coordinator-backend";
import { getSupabaseClient } from "@/lib/supabase";
import type { ManagerCreateShiftInput, ManagerEditShiftInput, ManagerMessageInput } from "@/lib/validation/manager";

function normalizeCoverageRowJoins(row: Omit<ManagerCoverageRow, "urgency">): Omit<ManagerCoverageRow, "urgency"> {
  const c = row.clients as unknown;
  const clients = (Array.isArray(c) ? c[0] ?? null : c) as ShiftEmbeddedClient | null;
  const w = row.worker as unknown;
  const worker = (Array.isArray(w) ? w[0] ?? null : w) as { full_name: string | null } | null;
  return { ...row, clients, worker };
}

export async function getManagerDashboardData() {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  try {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    const [{ count: shiftsToday }, { count: uncovered }, { count: openIncidents }, { count: urgentNeeds }] = await Promise.all([
      supabase
        .from("shifts")
        .select("*", { count: "exact", head: true })
        .gte("start_at", start.toISOString())
        .lte("start_at", end.toISOString()),
      supabase
        .from("shifts")
        .select("*", { count: "exact", head: true })
        .gte("start_at", start.toISOString())
        .lte("start_at", end.toISOString())
        .or("status.eq.unfilled,worker_id.is.null"),
      supabase.from("incidents").select("*", { count: "exact", head: true }).neq("status", "resolved"),
      supabase
        .from("incidents")
        .select("*", { count: "exact", head: true })
        .in("severity", ["high", "critical"])
        .neq("status", "resolved"),
    ]);
    return {
      shiftsToday: shiftsToday ?? 0,
      uncovered: uncovered ?? 0,
      openIncidents: openIncidents ?? 0,
      urgentNeeds: urgentNeeds ?? 0,
    };
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : "Failed to load manager dashboard.");
  }
}

export type ManagerCoverageRow = {
  id: string;
  client_id: string | null;
  worker_id: string | null;
  start_at: string;
  end_at: string;
  status: string;
  urgency: "low" | "medium" | "high" | "critical";
  clients: ShiftEmbeddedClient | null;
  worker: { full_name: string | null } | null;
};

function urgencyForShift(row: {
  status: string;
  worker: { full_name: string | null } | null;
  start_at: string;
}): ManagerCoverageRow["urgency"] {
  const unfilled = row.status === "unfilled" || !row.worker?.full_name;
  const start = new Date(row.start_at).getTime();
  const hours = (start - Date.now()) / (1000 * 60 * 60);
  if (unfilled && hours < 4 && hours > -2) return "critical";
  if (unfilled) return "high";
  if (row.status === "active") return "low";
  return "medium";
}

export async function listManagerCoverageShifts(): Promise<ManagerCoverageRow[]> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const from = new Date();
  from.setDate(from.getDate() - 1);
  const { data, error } = await supabase
    .from("shifts")
    .select(
      `
      id, client_id, worker_id, start_at, end_at, status,
      clients ( full_name, suburb, address, ndis_number, latitude, longitude, gps_radius_metres ),
      worker:profiles!worker_id ( full_name )
    `
    )
    .gte("start_at", from.toISOString())
    .order("start_at", { ascending: true })
    .limit(60);
  if (error) throw new Error(error.message);
  const rows = ((data ?? []) as unknown as Omit<ManagerCoverageRow, "urgency">[]).map((r) => normalizeCoverageRowJoins(r));
  return rows.map((r) => ({ ...r, urgency: urgencyForShift(r) }));
}

export type ManagerIncidentRow = {
  id: string;
  severity: string;
  status: string;
  description: string;
  created_at: string;
  clientName: string | null;
  workerName: string | null;
};

export async function listManagerIncidents(): Promise<ManagerIncidentRow[]> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const { data, error } = await supabase
    .from("incidents")
    .select(
      `
      id, severity, status, description, created_at,
      clients ( full_name ),
      reporter:profiles!reported_by_worker_id ( full_name )
    `
    )
    .order("created_at", { ascending: false })
    .limit(40);
  if (error) throw new Error(error.message);
  return (data ?? []).map((row: Record<string, unknown>) => ({
    id: row.id as string,
    severity: row.severity as string,
    status: row.status as string,
    description: row.description as string,
    created_at: row.created_at as string,
    clientName: (row.clients as { full_name: string } | null)?.full_name ?? null,
    workerName: (row.reporter as { full_name: string } | null)?.full_name ?? null,
  }));
}

export function managerTipsFromStats(stats: { uncovered: number; openIncidents: number; urgentNeeds: number; shiftsToday: number }): string[] {
  const tips: string[] = [];
  if (stats.uncovered > 0) tips.push(`Cover ${stats.uncovered} unfilled or unassigned shift slot(s) in today's window.`);
  if (stats.urgentNeeds > 0) tips.push(`Review ${stats.urgentNeeds} high/critical incident(s) still open.`);
  if (stats.openIncidents > 0) tips.push(`${stats.openIncidents} total open incident(s) need coordinator follow-up.`);
  if (stats.shiftsToday > 0 && stats.uncovered === 0) tips.push(`${stats.shiftsToday} shift(s) scheduled today — monitor clock-ins and GPS compliance.`);
  if (tips.length === 0) tips.push("No critical staffing flags from live data. Use the AI console for ad-hoc questions.");
  return tips;
}

export async function createManagerShift(input: ManagerCreateShiftInput) {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  try {
    const { error } = await supabase.from("manager_actions").insert({
      action_type: "create_shift",
      action_payload: input,
      status: "approved",
      approval_required: false,
    });
    if (error) throw error;
    return { ok: true as const };
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : "Failed to create shift.");
  }
}

export async function updateManagerShift(input: ManagerEditShiftInput) {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  try {
    const { error } = await supabase.from("manager_actions").insert({
      action_type: "edit_shift",
      action_payload: input,
      status: "approved",
      approval_required: false,
    });
    if (error) throw error;
    return { ok: true as const };
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : "Failed to update shift.");
  }
}

export async function sendManagerBroadcast(input: ManagerMessageInput) {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  try {
    const { error } = await supabase.from("manager_actions").insert({
      action_type: "send_broadcast",
      action_payload: input,
      status: "approved",
      approval_required: false,
    });
    if (error) throw error;
    return { ok: true as const };
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : "Failed to send broadcast.");
  }
}
