"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function OfferRowActions({ offerId }: { offerId: string }) {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function accept() {
    setErr(null);
    setBusy("accept");
    const supabase = createClient();
    const { error } = await supabase.rpc("accept_shift_offer", { offer_id: offerId });
    setBusy(null);
    if (error) setErr(error.message);
    else router.refresh();
  }

  async function decline() {
    setErr(null);
    setBusy("decline");
    const supabase = createClient();
    const { error } = await supabase.rpc("decline_shift_offer", { offer_id: offerId });
    setBusy(null);
    if (error) setErr(error.message);
    else router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy !== null}
          onClick={accept}
          className="rounded-lg bg-[var(--ok)] px-3 py-1.5 text-sm font-medium text-black disabled:opacity-50"
        >
          {busy === "accept" ? "…" : "Accept"}
        </button>
        <button
          type="button"
          disabled={busy !== null}
          onClick={decline}
          className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm disabled:opacity-50"
        >
          {busy === "decline" ? "…" : "Decline"}
        </button>
      </div>
      {err ? <p className="max-w-xs text-right text-xs text-red-400">{err}</p> : null}
    </div>
  );
}
