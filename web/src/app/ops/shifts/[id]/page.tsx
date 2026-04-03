import Link from "next/link";
import { DevRoutePreview } from "@/components/DevRoutePreview";
import { getDevPreviewArea } from "@/lib/dev-login-bypass";
import { createClient } from "@/lib/supabase/server";
import { one } from "@/lib/embed";
import { notFound } from "next/navigation";
import { SendOfferForm } from "./SendOfferForm";

export default async function OpsShiftDetailPage({ params }: { params: Promise<{ id: string }> }) {
  if ((await getDevPreviewArea()) === "staff") {
    return <DevRoutePreview title="Shift detail" homeHref="/ops/dashboard" />;
  }

  const { id } = await params;
  const supabase = await createClient();

  const [{ data: shift, error }, { data: workers }, { data: offers }] = await Promise.all([
    supabase
      .from("shifts")
      .select(
        `
      id, worker_id, start_at, end_at, status, notes,
      clients ( full_name, suburb, address, ndis_number ),
      worker:profiles!worker_id ( full_name )
    `
      )
      .eq("id", id)
      .maybeSingle(),
    supabase.from("profiles").select("id, full_name").eq("role", "worker").order("full_name", { ascending: true }).limit(300),
    supabase.from("shift_offers").select("id, worker_id, status, created_at").eq("shift_id", id).order("created_at", { ascending: false }).limit(40),
  ]);

  if (error) return <p className="text-red-400">{error.message}</p>;
  if (!shift) notFound();

  type ClientEmbed = { full_name: string; suburb?: string | null; address?: string | null; ndis_number?: string | null };
  const client = one(shift.clients as unknown as ClientEmbed | ClientEmbed[] | null);
  const assigned = one(shift.worker as unknown as { full_name: string | null } | { full_name: string | null }[] | null);
  const wList = workers ?? [];
  const offerRows = offers ?? [];
  const openForOffers = shift.worker_id == null;

  let offerNames = new Map<string, string | null>();
  if (offerRows.length > 0) {
    const ids = [...new Set(offerRows.map((o) => o.worker_id as string))];
    const { data: profs } = await supabase.from("profiles").select("id, full_name").in("id", ids);
    offerNames = new Map((profs ?? []).map((p) => [p.id as string, p.full_name as string | null]));
  }

  return (
    <div className="flex flex-col gap-6">
      <Link href="/ops/coverage" className="text-sm text-[var(--accent)] hover:underline">
        ← Coverage
      </Link>
      <div>
        <h1 className="text-2xl font-semibold">{client?.full_name ?? "Shift"}</h1>
        <p className="mt-1 text-[var(--muted)]">
          {new Date(shift.start_at).toLocaleString()} — {new Date(shift.end_at).toLocaleString()}
        </p>
        <p className="mt-2 text-sm">
          Status: {shift.status}
          {assigned?.full_name ? ` · ${assigned.full_name}` : " · Unassigned"}
        </p>
      </div>

      {shift.notes ? (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
          <h2 className="text-sm font-medium text-[var(--muted)]">Notes</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm">{shift.notes}</p>
        </section>
      ) : null}

      <section className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
        <h2 className="mb-3 text-sm font-medium text-[var(--muted)]">Offers for this shift</h2>
        {offerRows.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No offers yet.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {offerRows.map((o) => (
              <li key={o.id} className="flex justify-between gap-2 border-b border-[var(--border)]/60 py-2 last:border-0">
                <span>{offerNames.get(o.worker_id as string) ?? o.worker_id}</span>
                <span className="text-[var(--muted)]">
                  {o.status} · {new Date(o.created_at as string).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {openForOffers ? (
        <SendOfferForm shiftId={shift.id} workers={wList} />
      ) : (
        <p className="text-sm text-[var(--muted)]">This shift already has an assigned worker. Clear the assignment in Supabase or the mobile app to send new offers.</p>
      )}
    </div>
  );
}
