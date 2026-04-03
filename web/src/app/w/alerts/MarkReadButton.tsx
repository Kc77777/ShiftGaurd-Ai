"use client";

import { useState } from "react";
import { markAlertRead } from "./actions";

export function MarkReadButton({ alertId }: { alertId: string }) {
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onClick() {
    setErr(null);
    const r = await markAlertRead(alertId);
    if (!r.ok) setErr(r.error);
    else setDone(true);
  }

  if (done) return <span className="text-xs text-[var(--muted)]">Read</span>;

  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" onClick={onClick} className="text-xs text-[var(--accent)] hover:underline">
        Mark read
      </button>
      {err ? <span className="text-xs text-red-400">{err}</span> : null}
    </div>
  );
}
