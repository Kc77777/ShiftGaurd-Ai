import type { ShiftEmbeddedClient } from "@/lib/services/coordinator-backend";
import { getSupabaseClient } from "@/lib/supabase";

export type ShiftOfferRow = {
  id: string;
  shift_id: string;
  worker_id: string;
  status: string;
  personal_message: string | null;
  created_at: string;
  responded_at: string | null;
  shifts: {
    id: string;
    start_at: string;
    end_at: string;
    status: string;
    clients: { full_name: string; suburb: string | null } | null;
  } | null;
};

export async function countPendingOffersForWorker(): Promise<number> {
  const supabase = getSupabaseClient();
  if (!supabase) return 0;
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return 0;
  const { count, error } = await supabase
    .from("shift_offers")
    .select("*", { count: "exact", head: true })
    .eq("worker_id", u.user.id)
    .eq("status", "pending");
  if (error) return 0;
  return count ?? 0;
}

export async function listPendingOffersForWorker(): Promise<ShiftOfferRow[]> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Not signed in.");
  const { data, error } = await supabase
    .from("shift_offers")
    .select(
      `
      id, shift_id, worker_id, status, personal_message, created_at, responded_at,
      shifts (
        id, start_at, end_at, status,
        clients ( full_name, suburb )
      )
    `
    )
    .eq("worker_id", u.user.id)
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as ShiftOfferRow[];
  return rows.map((row) => {
    let s = row.shifts as unknown;
    if (Array.isArray(s)) s = s[0] ?? null;
    const shift = s as ShiftOfferRow["shifts"];
    if (!shift) return { ...row, shifts: null };
    const c = shift.clients as unknown;
    const clients = (Array.isArray(c) ? c[0] ?? null : c) as { full_name: string; suburb: string | null } | null;
    return { ...row, shifts: { ...shift, clients } };
  });
}

export type StaffOfferListItem = {
  id: string;
  worker_id: string;
  status: string;
  created_at: string;
  worker: { full_name: string | null } | null;
};

export async function listOffersForShift(shiftId: string): Promise<StaffOfferListItem[]> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const { data: rows, error } = await supabase
    .from("shift_offers")
    .select("id, worker_id, status, created_at")
    .eq("shift_id", shiftId)
    .order("created_at", { ascending: false })
    .limit(40);
  if (error) throw new Error(error.message);
  const list = rows ?? [];
  if (list.length === 0) return [];
  const ids = [...new Set(list.map((r) => r.worker_id as string))];
  const { data: profs, error: pErr } = await supabase.from("profiles").select("id, full_name").in("id", ids);
  if (pErr) throw new Error(pErr.message);
  const nameById = new Map((profs ?? []).map((p: { id: string; full_name: string | null }) => [p.id, p.full_name]));
  return list.map((r) => ({
    id: r.id as string,
    worker_id: r.worker_id as string,
    status: r.status as string,
    created_at: r.created_at as string,
    worker: { full_name: nameById.get(r.worker_id as string) ?? null },
  }));
}

export async function sendShiftOffer(params: {
  shiftId: string;
  workerId: string;
  personalMessage?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase not configured." };
  const { data: userData, error: uErr } = await supabase.auth.getUser();
  if (uErr || !userData.user) return { ok: false, error: "Not signed in." };

  const { data: prof, error: pErr } = await supabase.from("profiles").select("organization_id").eq("id", userData.user.id).maybeSingle();
  if (pErr || !prof?.organization_id) return { ok: false, error: "No organisation on profile." };

  const { error } = await supabase.from("shift_offers").insert({
    organization_id: prof.organization_id,
    shift_id: params.shiftId,
    worker_id: params.workerId,
    offered_by_user_id: userData.user.id,
    status: "pending",
    personal_message: params.personalMessage?.trim() || null,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function cancelShiftOffer(offerId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase not configured." };
  const { error } = await supabase.from("shift_offers").update({ status: "cancelled", responded_at: new Date().toISOString() }).eq("id", offerId).eq("status", "pending");
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function acceptShiftOffer(offerId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase not configured." };
  const { error } = await supabase.rpc("accept_shift_offer", { offer_id: offerId });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function declineShiftOffer(offerId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase not configured." };
  const { error } = await supabase.rpc("decline_shift_offer", { offer_id: offerId });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function getShiftOpenForOffers(shiftId: string): Promise<{
  id: string;
  worker_id: string | null;
  start_at: string;
  end_at: string;
  status: string;
  clients: ShiftEmbeddedClient | null;
} | null> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase client not configured.");
  const { data, error } = await supabase
    .from("shifts")
    .select(
      `
      id, worker_id, start_at, end_at, status,
      clients ( full_name, suburb, address, ndis_number, latitude, longitude, gps_radius_metres )
    `
    )
    .eq("id", shiftId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const r = data as {
    id: string;
    worker_id: string | null;
    start_at: string;
    end_at: string;
    status: string;
    clients: unknown;
  };
  const cx = r.clients;
  const clients = (Array.isArray(cx) ? cx[0] : cx) as ShiftEmbeddedClient | null;
  return { id: r.id, worker_id: r.worker_id, start_at: r.start_at, end_at: r.end_at, status: r.status, clients };
}
