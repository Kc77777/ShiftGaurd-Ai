"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function markAlertRead(alertId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("worker_alerts").update({ read_at: new Date().toISOString() }).eq("id", alertId);
  if (error) return { ok: false as const, error: error.message };
  revalidatePath("/w/alerts");
  return { ok: true as const };
}
