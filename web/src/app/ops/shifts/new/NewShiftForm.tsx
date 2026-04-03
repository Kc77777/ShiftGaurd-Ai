"use client";

import { useActionState } from "react";
import { createShift, type CreateShiftState } from "../actions";

export function NewShiftForm({
  clients,
  workers,
}: {
  clients: { id: string; full_name: string }[];
  workers: { id: string; full_name: string | null }[];
}) {
  const [state, formAction, pending] = useActionState(createShift, null as CreateShiftState);

  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--muted)]">Client</span>
        <select
          name="client_id"
          required
          className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 outline-none focus:border-[var(--accent)]"
        >
          <option value="">Select…</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.full_name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--muted)]">Start</span>
        <input
          name="start_at"
          type="datetime-local"
          required
          className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 outline-none focus:border-[var(--accent)]"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--muted)]">End</span>
        <input
          name="end_at"
          type="datetime-local"
          required
          className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 outline-none focus:border-[var(--accent)]"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--muted)]">Assign worker (optional)</span>
        <select name="worker_id" className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 outline-none focus:border-[var(--accent)]">
          <option value="">Leave unfilled</option>
          {workers.map((w) => (
            <option key={w.id} value={w.id}>
              {w.full_name ?? w.id}
            </option>
          ))}
        </select>
      </label>
      {state?.error ? <p className="text-sm text-red-400">{state.error}</p> : null}
      <button type="submit" disabled={pending} className="mt-2 rounded-lg bg-[var(--accent)] py-2.5 text-sm font-medium text-white disabled:opacity-50">
        {pending ? "Creating…" : "Create shift"}
      </button>
    </form>
  );
}
