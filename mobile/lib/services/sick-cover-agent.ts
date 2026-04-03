import type { ShiftEmbeddedClient } from "@/lib/services/coordinator-backend";
import { getSupabaseClient } from "@/lib/supabase";

export type SickCoverCandidateRow = {
  worker_id: string;
  full_name: string | null;
  availability_weekly: unknown;
};

export function candidatePassesAvailabilityFilter(
  weekly: unknown,
  shiftStart: Date,
  shiftEnd: Date
): boolean {
  if (!weekly || typeof weekly !== "object") return true;
  const w = weekly as Record<string, unknown>;
  if (Object.keys(w).length === 0) return true;
  const dayKey = String(shiftStart.getDay());
  const slots = w[dayKey];
  if (!Array.isArray(slots) || slots.length === 0) return false;
  const sH = shiftStart.getHours() + shiftStart.getMinutes() / 60;
  const eH = shiftEnd.getHours() + shiftEnd.getMinutes() / 60;
  for (const slot of slots) {
    if (!Array.isArray(slot) || slot.length < 2) continue;
    const a = Number(slot[0]);
    const b = Number(slot[1]);
    if (Number.isNaN(a) || Number.isNaN(b)) continue;
    if (a < eH && b > sH) return true;
  }
  return false;
}

export async function rpcListSickCoverCandidates(shiftId: string, excludeWorkerId: string | null): Promise<SickCoverCandidateRow[]> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const { data, error } = await supabase.rpc("list_sick_cover_candidates", {
    p_shift_id: shiftId,
    p_exclude_worker_id: excludeWorkerId,
  });
  if (error) throw new Error(error.message);
  return (data ?? []) as SickCoverCandidateRow[];
}

export type ShiftForSickCover = {
  id: string;
  organization_id: string;
  start_at: string;
  end_at: string;
  worker_id: string | null;
  clients: ShiftEmbeddedClient | null;
};

export async function getShiftForSickCover(shiftId: string): Promise<ShiftForSickCover | null> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const { data, error } = await supabase
    .from("shifts")
    .select(
      `
      id, organization_id, start_at, end_at, worker_id,
      clients ( full_name, suburb, address, ndis_number, latitude, longitude, gps_radius_metres )
    `
    )
    .eq("id", shiftId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const row = data as unknown as {
    id: string;
    organization_id: string;
    start_at: string;
    end_at: string;
    worker_id: string | null;
    clients: ShiftEmbeddedClient | ShiftEmbeddedClient[] | null;
  };
  const clients = Array.isArray(row.clients) ? row.clients[0] ?? null : row.clients;
  return { ...row, clients };
}

export function filterCandidatesByAvailability(
  candidates: SickCoverCandidateRow[],
  shiftStart: Date,
  shiftEnd: Date,
  requireAvailabilityMatch: boolean
): SickCoverCandidateRow[] {
  if (!requireAvailabilityMatch) return candidates;
  return candidates.filter((c) => candidatePassesAvailabilityFilter(c.availability_weekly, shiftStart, shiftEnd));
}

export async function startSickCoverBroadcast(params: {
  shiftId: string;
  excludeWorkerId: string | null;
  message: string;
  requireAvailabilityMatch: boolean;
}): Promise<{ ok: true; requestId: string; notified: number } | { ok: false; error: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase not configured." };
  const { data: userData, error: uErr } = await supabase.auth.getUser();
  if (uErr || !userData.user) return { ok: false, error: "Not signed in." };

  const shift = await getShiftForSickCover(params.shiftId);
  if (!shift) return { ok: false, error: "Shift not found." };

  const start = new Date(shift.start_at);
  const end = new Date(shift.end_at);

  let candidates = await rpcListSickCoverCandidates(params.shiftId, params.excludeWorkerId);
  candidates = filterCandidatesByAvailability(candidates, start, end, params.requireAvailabilityMatch);

  if (candidates.length === 0) {
    return {
      ok: false,
      error: params.requireAvailabilityMatch
        ? "No workers match roster + weekly availability. Try turning off “match availability” or update profiles.availability_weekly in Supabase."
        : "No workers are free for this time window (everyone has another shift or is excluded).",
    };
  }

  const { data: reqRow, error: reqErr } = await supabase
    .from("sick_cover_requests")
    .insert({
      organization_id: shift.organization_id,
      shift_id: params.shiftId,
      sick_worker_id: params.excludeWorkerId,
      initiated_by_user_id: userData.user.id,
      status: "notifying",
      broadcast_note: params.message.trim().slice(0, 2000),
    })
    .select("id")
    .single();
  if (reqErr || !reqRow) return { ok: false, error: reqErr?.message ?? "Could not create cover request." };

  const requestId = reqRow.id as string;
  let notified = 0;

  for (const c of candidates) {
    const { data: inv, error: invErr } = await supabase
      .from("sick_cover_invites")
      .insert({
        organization_id: shift.organization_id,
        request_id: requestId,
        worker_id: c.worker_id,
        status: "pending",
      })
      .select("id")
      .single();
    if (invErr || !inv) continue;

    const { error: alErr } = await supabase.from("worker_alerts").insert({
      organization_id: shift.organization_id,
      worker_id: c.worker_id,
      title: "Urgent — can you cover a shift?",
      body: params.message.trim(),
      severity: "critical",
      metadata: {
        kind: "sick_cover_invite",
        invite_id: inv.id,
        request_id: requestId,
        shift_id: params.shiftId,
      },
    });
    if (!alErr) notified += 1;
  }

  if (notified === 0) {
    await supabase.from("sick_cover_requests").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("id", requestId);
    return { ok: false, error: "Could not send alerts (check worker_alerts permissions)." };
  }

  return { ok: true, requestId, notified };
}

export async function acceptSickCoverInvite(inviteId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase not configured." };
  const { error } = await supabase.rpc("accept_sick_cover_invite", { p_invite_id: inviteId });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function declineSickCoverInvite(inviteId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase not configured." };
  const { error } = await supabase.rpc("decline_sick_cover_invite", { p_invite_id: inviteId });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
