"use client";

import { useState } from "react";
import { clockEventAction } from "./actions";

export function ClockButtons({ shiftId }: { shiftId: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState<string | null>(null);

  async function run(type: "clock_in" | "clock_out") {
    setMsg(null);
    setLoading(type);
    const r = await clockEventAction(shiftId, type);
    setLoading(null);
    if (!r.ok) setMsg(r.error);
    else setMsg(type === "clock_in" ? "Clock-in recorded." : "Clock-out recorded.");
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={loading !== null}
          onClick={() => run("clock_in")}
          className="rounded-lg bg-[var(--ok)] px-4 py-2 text-sm font-medium text-black disabled:opacity-50"
        >
          {loading === "clock_in" ? "…" : "Clock in"}
        </button>
        <button
          type="button"
          disabled={loading !== null}
          onClick={() => run("clock_out")}
          className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          {loading === "clock_out" ? "…" : "Clock out"}
        </button>
      </div>
      {msg ? <p className="text-sm text-[var(--muted)]">{msg}</p> : null}
      <p className="text-xs text-[var(--muted)]">GPS is not captured in the browser portal; use the mobile app for verified clock-ins.</p>
    </div>
  );
}
