"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export type CreateShiftState = { error: string } | null;

export async function createShift(_prev: CreateShiftState, formData: FormData): Promise<CreateShiftState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in." };

  const { data: prof, error: pErr } = await supabase.from("profiles").select("organization_id").eq("id", user.id).maybeSingle();
  if (pErr || !prof?.organization_id) return { error: "No organisation on profile." };

  const clientId = String(formData.get("client_id") ?? "").trim();
  const startRaw = String(formData.get("start_at") ?? "").trim();
  const endRaw = String(formData.get("end_at") ?? "").trim();
  const workerRaw = String(formData.get("worker_id") ?? "").trim();
  if (!clientId || !startRaw || !endRaw) return { error: "Client and times are required." };

  const startAt = new Date(startRaw);
  const endAt = new Date(endRaw);
  if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) return { error: "Invalid dates." };
  if (endAt <= startAt) return { error: "End must be after start." };

  const workerId = workerRaw.length > 0 ? workerRaw : null;
  const status = workerId ? "scheduled" : "unfilled";

  const { data: inserted, error } = await supabase
    .from("shifts")
    .insert({
      organization_id: prof.organization_id,
      client_id: clientId,
      worker_id: workerId,
      start_at: startAt.toISOString(),
      end_at: endAt.toISOString(),
      status,
    })
    .select("id")
    .single();

  if (error) return { error: error.message };
  redirect(`/ops/shifts/${inserted.id}`);
}

export async function sendShiftOffer(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, error: "Not signed in." };

  const { data: prof, error: pErr } = await supabase.from("profiles").select("organization_id").eq("id", user.id).maybeSingle();
  if (pErr || !prof?.organization_id) return { ok: false as const, error: "No organisation on profile." };

  const shiftId = String(formData.get("shift_id") ?? "").trim();
  const workerId = String(formData.get("worker_id") ?? "").trim();
  const message = String(formData.get("personal_message") ?? "").trim();
  if (!shiftId || !workerId) return { ok: false as const, error: "Shift and worker are required." };

  const { error } = await supabase.from("shift_offers").insert({
    organization_id: prof.organization_id,
    shift_id: shiftId,
    worker_id: workerId,
    offered_by_user_id: user.id,
    status: "pending",
    personal_message: message || null,
  });
  if (error) return { ok: false as const, error: error.message };
  return { ok: true as const };
}
