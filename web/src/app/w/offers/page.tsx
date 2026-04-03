import Link from "next/link";
import { DevRoutePreview } from "@/components/DevRoutePreview";
import { getDevPreviewArea } from "@/lib/dev-login-bypass";
import { createClient } from "@/lib/supabase/server";
import { one } from "@/lib/embed";
import { OfferRowActions } from "./OfferRowActions";

export default async function WorkerOffersPage() {
  if ((await getDevPreviewArea()) === "worker") {
    return <DevRoutePreview title="Shift offers" homeHref="/w/dashboard" />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("shift_offers")
    .select(
      `
      id, shift_id, status, personal_message, created_at,
      shifts (
        id, start_at, end_at, status,
        clients ( full_name, suburb )
      )
    `
    )
    .eq("worker_id", user.id)
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return <p className="text-red-400">{error.message}</p>;

  const rows = data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Shift offers</h1>
      {rows.length === 0 ? (
        <p className="text-[var(--muted)]">No pending offers.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => {
            type ShiftEmbed = { id: string; start_at: string; end_at: string; clients?: unknown };
            const shift = one(row.shifts as unknown as ShiftEmbed | ShiftEmbed[] | null);
            const client = one(shift?.clients as unknown as { full_name: string; suburb?: string | null } | { full_name: string; suburb?: string | null }[] | null);
            return (
              <li
                key={row.id}
                className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="font-medium">{client?.full_name ?? "Open shift"}</div>
                  {shift ? (
                    <div className="mt-1 text-sm text-[var(--muted)]">
                      {new Date(shift.start_at).toLocaleString()} — {new Date(shift.end_at).toLocaleString()}
                    </div>
                  ) : null}
                  {client?.suburb ? <div className="text-xs text-[var(--muted)]">{client.suburb}</div> : null}
                  {row.personal_message ? <p className="mt-2 text-sm italic text-[var(--muted)]">&ldquo;{row.personal_message}&rdquo;</p> : null}
                  {shift ? (
                    <Link href={`/w/shifts/${shift.id}`} className="mt-2 inline-block text-sm text-[var(--accent)] hover:underline">
                      View shift (after accept)
                    </Link>
                  ) : null}
                </div>
                <OfferRowActions offerId={row.id} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
