import { getSupabaseClient } from "@/lib/supabase";
import type { Json } from "@/types/database";

export type WorkerShiftListItem = {
  id: string;
  organization_id: string;
  client_id: string;
  worker_id: string | null;
  start_at: string;
  end_at: string;
  status: string;
  shift_type: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  clients: {
    full_name: string;
    ndis_number: string | null;
    address: string | null;
    suburb: string | null;
    gps_radius_metres: number;
    latitude: number | null;
    longitude: number | null;
  } | null;
};

/** PostgREST FK embeds may return `clients` as a one-element array. */
function normalizeWorkerShiftRow(row: WorkerShiftListItem): WorkerShiftListItem {
  const c = row.clients as unknown;
  const clients = (Array.isArray(c) ? c[0] ?? null : c) as WorkerShiftListItem["clients"];
  return { ...row, clients };
}

export type ListWorkerShiftsOptions = {
  from?: Date;
  to?: Date;
};

/** Assigned shifts for the signed-in worker (date range via options). */
export async function listWorkerShifts(options?: ListWorkerShiftsOptions): Promise<WorkerShiftListItem[]> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) throw new Error("Not signed in.");

  const from =
    options?.from ??
    (() => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      return d;
    })();

  let q = supabase
    .from("shifts")
    .select(
      `
      *,
      clients ( full_name, ndis_number, address, suburb, gps_radius_metres, latitude, longitude )
    `
    )
    .eq("worker_id", userData.user.id)
    .gte("start_at", from.toISOString())
    .order("start_at", { ascending: true });

  if (options?.to) q = q.lte("start_at", options.to.toISOString());

  const { data, error } = await q;

  if (error) throw new Error(error.message);
  return ((data ?? []) as WorkerShiftListItem[]).map(normalizeWorkerShiftRow);
}

export async function getWorkerProfile(): Promise<{ full_name: string | null; team_name: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) throw new Error("Not signed in.");
  const { data, error } = await supabase.from("profiles").select("full_name, team_name").eq("id", userData.user.id).maybeSingle();
  if (error) throw new Error(error.message);
  return { full_name: data?.full_name ?? null, team_name: data?.team_name ?? null };
}

export async function getWorkerShiftById(shiftId: string): Promise<WorkerShiftListItem | null> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) throw new Error("Not signed in.");
  const { data, error } = await supabase
    .from("shifts")
    .select(
      `
      *,
      clients ( full_name, ndis_number, address, suburb, gps_radius_metres, latitude, longitude )
    `
    )
    .eq("id", shiftId)
    .eq("worker_id", userData.user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const row = (data as WorkerShiftListItem) ?? null;
  return row ? normalizeWorkerShiftRow(row) : null;
}

export type WorkerClientRow = {
  id: string;
  full_name: string;
  ndis_number: string | null;
  address: string | null;
  suburb: string | null;
  gps_radius_metres: number;
  latitude: number | null;
  longitude: number | null;
};

export async function getWorkerClientById(clientId: string): Promise<WorkerClientRow | null> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const { data, error } = await supabase
    .from("clients")
    .select("id, full_name, ndis_number, address, suburb, gps_radius_metres, latitude, longitude")
    .eq("id", clientId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as WorkerClientRow) ?? null;
}

export async function insertClockEvent(params: {
  shiftId: string;
  eventType: "clock_in" | "clock_out";
  latitude?: number;
  longitude?: number;
  distanceMetres?: number;
  withinRadius?: boolean;
}) {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) throw new Error("Not signed in.");

  const { error } = await supabase.from("shift_clock_events").insert({
    shift_id: params.shiftId,
    worker_id: userData.user.id,
    event_type: params.eventType,
    latitude: params.latitude ?? null,
    longitude: params.longitude ?? null,
    distance_metres: params.distanceMetres ?? null,
    within_radius: params.withinRadius ?? null,
    metadata: {},
  });
  if (error) throw new Error(error.message);
  return { ok: true as const };
}

export async function upsertComplianceLog(params: {
  shiftId: string;
  activities: string[];
  notes: string | null;
  aiSummary?: string | null;
  checklist?: Json;
}) {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) throw new Error("Not signed in.");

  const { error } = await supabase.from("shift_compliance_logs").upsert(
    {
      shift_id: params.shiftId,
      worker_id: userData.user.id,
      activities: params.activities,
      notes: params.notes,
      ai_summary: params.aiSummary ?? null,
      checklist: params.checklist ?? {},
    },
    { onConflict: "shift_id,worker_id" }
  );
  if (error) throw new Error(error.message);
  return { ok: true as const };
}

export async function createWorkerIncident(params: {
  shiftId?: string;
  clientId?: string;
  incidentType: string;
  severity: "low" | "medium" | "high" | "critical";
  description: string;
}) {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) throw new Error("Not signed in.");

  const { data, error } = await supabase
    .from("incidents")
    .insert({
      shift_id: params.shiftId ?? null,
      client_id: params.clientId ?? null,
      reported_by_worker_id: userData.user.id,
      incident_type: params.incidentType,
      severity: params.severity,
      description: params.description,
      status: "new",
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  return { ok: true as const, id: data.id };
}

export async function listWorkerAlerts() {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) throw new Error("Not signed in.");

  const { data, error } = await supabase
    .from("worker_alerts")
    .select("id, title, body, severity, created_at, read_at, metadata")
    .eq("worker_id", userData.user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw new Error(error.message);
  return data ?? [];
}
