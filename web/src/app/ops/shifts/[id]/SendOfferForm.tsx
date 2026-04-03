"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { sendShiftOffer } from "../actions";

export function SendOfferForm({
  shiftId,
  workers,
}: {
  shiftId: string;
  workers: { id: string; full_name: string | null }[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const fd = new FormData(e.currentTarget);
    const r = await sendShiftOffer(fd);
    setPending(false);
    if (!r.ok) setError(r.error);
    else {
      e.currentTarget.reset();
      (e.currentTarget.elements.namedItem("shift_id") as HTMLInputElement).value = shiftId;
      router.refresh();
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
      <input type="hidden" name="shift_id" value={shiftId} />
      <h2 className="text-sm font-medium text-[var(--muted)]">Send offer to worker</h2>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--muted)]">Worker</span>
        <select
          name="worker_id"
          required
          className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 outline-none focus:border-[var(--accent)]"
        >
          <option value="">Select…</option>
          {workers.map((w) => (
            <option key={w.id} value={w.id}>
              {w.full_name ?? w.id}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--muted)]">Message (optional)</span>
        <textarea
          name="personal_message"
          rows={2}
          className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 outline-none focus:border-[var(--accent)]"
        />
      </label>
      {error ? <p className="text-sm text-red-400">{error}</p> : null}
      <button type="submit" disabled={pending} className="rounded-lg border border-[var(--accent)] py-2 text-sm font-medium text-[var(--accent)] disabled:opacity-50">
        {pending ? "Sending…" : "Send offer"}
      </button>
    </form>
  );
}
