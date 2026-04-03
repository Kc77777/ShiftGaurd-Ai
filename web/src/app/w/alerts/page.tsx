import { DevRoutePreview } from "@/components/DevRoutePreview";
import { getDevPreviewArea } from "@/lib/dev-login-bypass";
import { createClient } from "@/lib/supabase/server";
import { MarkReadButton } from "./MarkReadButton";

export default async function WorkerAlertsPage() {
  if ((await getDevPreviewArea()) === "worker") {
    return <DevRoutePreview title="Alerts" homeHref="/w/dashboard" />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("worker_alerts")
    .select("id, title, body, severity, read_at, created_at")
    .eq("worker_id", user.id)
    .order("created_at", { ascending: false })
    .limit(60);

  if (error) return <p className="text-red-400">{error.message}</p>;

  const rows = data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Alerts</h1>
      {rows.length === 0 ? (
        <p className="text-[var(--muted)]">No alerts.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((row) => (
            <li
              key={row.id}
              className={`flex flex-col gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 sm:flex-row sm:items-start sm:justify-between ${
                row.read_at ? "opacity-70" : ""
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{row.title}</span>
                  <span className="rounded bg-[var(--accent-muted)] px-1.5 py-0.5 text-xs text-[var(--muted)]">{row.severity}</span>
                </div>
                {row.body ? <p className="mt-2 text-sm text-[var(--muted)]">{row.body}</p> : null}
                <p className="mt-2 text-xs text-[var(--muted)]">{new Date(row.created_at).toLocaleString()}</p>
              </div>
              {!row.read_at ? <MarkReadButton alertId={row.id} /> : <span className="text-xs text-[var(--muted)]">Read</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
