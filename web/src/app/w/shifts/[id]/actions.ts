"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function clockEventAction(shiftId: string, eventType: "clock_in" | "clock_out") {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, error: "Not signed in." };

  const { error } = await supabase.from("shift_clock_events").insert({
    shift_id: shiftId,
    worker_id: user.id,
    event_type: eventType,
    metadata: {},
  });
  if (error) return { ok: false as const, error: error.message };
  revalidatePath(`/w/shifts/${shiftId}`);
  return { ok: true as const };
}
