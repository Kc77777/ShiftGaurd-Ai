import { getSupabaseClient } from "@/lib/supabase";

/** Client fields embedded on shift queries (roster, coverage, detail). */
export type ShiftEmbeddedClient = {
  full_name: string;
  suburb: string | null;
  address: string | null;
  ndis_number: string | null;
  latitude: number | null;
  longitude: number | null;
  gps_radius_metres: number | null;
};

export type CoordinatorShiftRow = {
  id: string;
  client_id?: string;
  worker_id?: string | null;
  start_at: string;
  end_at: string;
  status: string;
  clients: ShiftEmbeddedClient | null;
  worker: { full_name: string | null } | null;
};

/** PostgREST sometimes returns FK embeds as single-element arrays. */
function normalizeShiftRowJoins(row: CoordinatorShiftRow): CoordinatorShiftRow {
  const c = row.clients as unknown;
  const clients = (Array.isArray(c) ? c[0] ?? null : c) as ShiftEmbeddedClient | null;
  const w = row.worker as unknown;
  const worker = (Array.isArray(w) ? w[0] ?? null : w) as { full_name: string | null } | null;
  return { ...row, clients, worker };
}

export type CoordinatorClientRow = {
  id: string;
  full_name: string;
  ndis_number: string | null;
  suburb: string | null;
  address: string | null;
  gps_radius_metres: number;
};

export type CoordinatorWorkerRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string | null;
};

export type RosterMemberRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string | null;
};

const ROSTER_ROLE_ORDER: Record<string, number> = {
  worker: 0,
  coordinator: 1,
  supervisor: 2,
  manager: 2,
  admin: 3,
  org_admin: 3,
};

function sortRosterMembers(members: RosterMemberRow[]): RosterMemberRow[] {
  return [...members].sort((a, b) => {
    const ra = ROSTER_ROLE_ORDER[(a.role ?? "").toLowerCase()] ?? 9;
    const rb = ROSTER_ROLE_ORDER[(b.role ?? "").toLowerCase()] ?? 9;
    if (ra !== rb) return ra - rb;
    return (a.full_name ?? "").localeCompare(b.full_name ?? "", undefined, { sensitivity: "base" });
  });
}

export async function listRosterRegisteredMembers(): Promise<RosterMemberRow[]> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role")
    .order("full_name", { ascending: true, nullsFirst: false })
    .limit(400);
  if (error) throw new Error(error.message);
  return sortRosterMembers((data ?? []) as RosterMemberRow[]);
}

export async function listCoordinatorShifts(): Promise<CoordinatorShiftRow[]> {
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
    .limit(80);
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as CoordinatorShiftRow[]).map((row) => normalizeShiftRowJoins(row));
}

export async function listCoordinatorClients(): Promise<CoordinatorClientRow[]> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const { data, error } = await supabase
    .from("clients")
    .select("id, full_name, ndis_number, suburb, address, gps_radius_metres")
    .order("full_name", { ascending: true })
    .limit(200);
  if (error) throw new Error(error.message);
  return (data ?? []) as CoordinatorClientRow[];
}

export async function listCoordinatorWorkers(): Promise<CoordinatorWorkerRow[]> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role")
    .eq("role", "worker")
    .order("full_name", { ascending: true })
    .limit(200);
  if (error) throw new Error(error.message);
  return (data ?? []) as CoordinatorWorkerRow[];
}

export async function getCoordinatorDashboardCounts(): Promise<{
  openShifts: number;
  activeShifts: number;
  openIncidents: number;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const [{ count: openShifts }, { count: activeShifts }, { count: openIncidents }] = await Promise.all([
    supabase
      .from("shifts")
      .select("*", { count: "exact", head: true })
      .eq("status", "scheduled")
      .gte("start_at", start.toISOString())
      .lte("start_at", end.toISOString()),
    supabase.from("shifts").select("*", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("incidents").select("*", { count: "exact", head: true }).neq("status", "resolved"),
  ]);
  return {
    openShifts: openShifts ?? 0,
    activeShifts: activeShifts ?? 0,
    openIncidents: openIncidents ?? 0,
  };
}

export async function getCoordinatorShiftById(shiftId: string): Promise<CoordinatorShiftRow | null> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const { data, error } = await supabase
    .from("shifts")
    .select(
      `
      id, client_id, worker_id, start_at, end_at, status,
      clients ( full_name, suburb, address, ndis_number, latitude, longitude, gps_radius_metres ),
      worker:profiles!worker_id ( full_name )
    `
    )
    .eq("id", shiftId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const row = (data as unknown as CoordinatorShiftRow | null) ?? null;
  return row ? normalizeShiftRowJoins(row) : null;
}

export async function createCoordinatorShift(input: {
  clientId: string;
  workerId: string | null;
  date: string;
  startLocal: string;
  endLocal: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase not configured." };
  const { data: userData, error: uErr } = await supabase.auth.getUser();
  if (uErr || !userData.user) return { ok: false, error: "Not signed in." };

  const { data: prof, error: pErr } = await supabase.from("profiles").select("organization_id").eq("id", userData.user.id).maybeSingle();
  if (pErr || !prof?.organization_id) return { ok: false, error: "No organisation on profile." };

  const start = new Date(`${input.date}T${input.startLocal}:00`);
  const end = new Date(`${input.date}T${input.endLocal}:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return { ok: false, error: "Invalid date or times." };
  }

  const { error } = await supabase.from("shifts").insert({
    organization_id: prof.organization_id,
    client_id: input.clientId,
    worker_id: input.workerId,
    start_at: start.toISOString(),
    end_at: end.toISOString(),
    status: input.workerId ? "scheduled" : "unfilled",
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function getCoordinatorInsightLines(stressSignals: number): Promise<string[]> {
  try {
    const { openShifts, activeShifts, openIncidents } = await getCoordinatorDashboardCounts();
    const lines: string[] = [];
    if (openShifts > 0) lines.push(`${openShifts} shift(s) scheduled today still in "scheduled" status — confirm assignments.`);
    if (activeShifts > 0) lines.push(`${activeShifts} active shift(s) in progress across the org.`);
    if (openIncidents > 0) lines.push(`${openIncidents} incident(s) not yet resolved — review escalation queue.`);
    if (stressSignals > 0) lines.push(`Worker flow store reports ${stressSignals} stress signal(s) this session — follow up if needed.`);
    if (lines.length === 0) lines.push("No open operational flags from live data. Roster and compliance look clear.");
    return lines;
  } catch {
    return ["Unable to load live coordinator metrics. Check connection and profile role."];
  }
}
