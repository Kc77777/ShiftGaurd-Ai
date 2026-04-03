import Link from "next/link";
import { DevRoutePreview } from "@/components/DevRoutePreview";
import { getDevPreviewArea } from "@/lib/dev-login-bypass";
import { createClient } from "@/lib/supabase/server";
import { one } from "@/lib/embed";
import { notFound } from "next/navigation";
import { ClockButtons } from "./ClockButtons";

export default async function WorkerShiftDetailPage({ params }: { params: Promise<{ id: string }> }) {
  if ((await getDevPreviewArea()) === "worker") {
    return <DevRoutePreview title="Shift detail" homeHref="/w/dashboard" />;
  }

  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("shifts")
    .select(
      `id, start_at, end_at, status, shift_type, notes,
      clients ( full_name, ndis_number, address, suburb, gps_radius_metres )`
    )
    .eq("id", id)
    .eq("worker_id", user.id)
    .maybeSingle();

  if (error) {
    return <p className="text-red-400">{error.message}</p>;
  }
  if (!data) notFound();

  type C = { full_name: string; ndis_number?: string | null; address?: string | null; suburb?: string | null; gps_radius_metres?: number };
  const client = one(data.clients as unknown as C | C[] | null);

  return (
    <div className="flex flex-col gap-6">
      <Link href="/w/shifts" className="text-sm text-[var(--accent)] hover:underline">
        ← Shifts
      </Link>
      <div>
        <h1 className="text-2xl font-semibold">{client?.full_name ?? "Shift"}</h1>
        <p className="mt-1 text-[var(--muted)]">
          {new Date(data.start_at).toLocaleString()} — {new Date(data.end_at).toLocaleString()}
        </p>
        <p className="mt-2 text-sm">
          Status: <span className="text-[var(--foreground)]">{data.status}</span>
          {data.shift_type ? ` · ${data.shift_type}` : ""}
        </p>
      </div>

      {client ? (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
          <h2 className="text-sm font-medium text-[var(--muted)]">Client</h2>
          <dl className="mt-2 space-y-1 text-sm">
            {client.ndis_number ? (
              <div>
                <dt className="inline text-[var(--muted)]">NDIS: </dt>
                <dd className="inline">{client.ndis_number}</dd>
              </div>
            ) : null}
            {client.address ? (
              <div>
                <dt className="inline text-[var(--muted)]">Address: </dt>
                <dd className="inline">{client.address}</dd>
              </div>
            ) : null}
            {client.suburb ? (
              <div>
                <dt className="inline text-[var(--muted)]">Suburb: </dt>
                <dd className="inline">{client.suburb}</dd>
              </div>
            ) : null}
          </dl>
        </section>
      ) : null}

      {data.notes ? (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
          <h2 className="text-sm font-medium text-[var(--muted)]">Notes</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm">{data.notes}</p>
        </section>
      ) : null}

      <section className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
        <h2 className="mb-3 text-sm font-medium text-[var(--muted)]">Time clock</h2>
        <ClockButtons shiftId={data.id} />
      </section>
    </div>
  );
}
