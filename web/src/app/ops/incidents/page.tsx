import { DevRoutePreview } from "@/components/DevRoutePreview";
import { getDevPreviewArea } from "@/lib/dev-login-bypass";
import { createClient } from "@/lib/supabase/server";

export default async function OpsIncidentsPage() {
  if ((await getDevPreviewArea()) === "staff") {
    return <DevRoutePreview title="Incidents" homeHref="/ops/dashboard" />;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("incidents")
    .select(
      `
      id, severity, status, description, created_at,
      clients ( full_name ),
      reporter:profiles!reported_by_worker_id ( full_name )
    `
    )
    .order("created_at", { ascending: false })
    .limit(40);

  if (error) return <p className="text-red-400">{error.message}</p>;

  const rows = data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Incidents</h1>
      {rows.length === 0 ? (
        <p className="text-[var(--muted)]">No incidents.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((row) => {
            const client = row.clients as { full_name?: string } | null;
            const rep = row.reporter as { full_name?: string | null } | null;
            return (
              <li key={row.id} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded px-1.5 py-0.5 text-xs ${row.severity === "critical" || row.severity === "high" ? "bg-red-950 text-red-200" : "bg-[var(--accent-muted)] text-[var(--muted)]"}`}>
                    {row.severity}
                  </span>
                  <span className="text-xs text-[var(--muted)]">{row.status}</span>
                  <span className="text-xs text-[var(--muted)]">{new Date(row.created_at).toLocaleString()}</span>
                </div>
                <p className="mt-2 text-sm">{row.description}</p>
                <p className="mt-2 text-xs text-[var(--muted)]">
                  Client: {client?.full_name ?? "—"} · Reported by: {rep?.full_name ?? "—"}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
