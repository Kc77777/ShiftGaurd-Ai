import Link from "next/link";
import { DevRoutePreview } from "@/components/DevRoutePreview";
import { getDevPreviewArea } from "@/lib/dev-login-bypass";
import { createClient } from "@/lib/supabase/server";
import { one } from "@/lib/embed";

function urgencyFor(row: { status: string; worker: { full_name: string | null } | null; start_at: string }): string {
  const unfilled = row.status === "unfilled" || !row.worker?.full_name;
  const hours = (new Date(row.start_at).getTime() - Date.now()) / (1000 * 60 * 60);
  if (unfilled && hours < 4 && hours > -2) return "critical";
  if (unfilled) return "high";
  if (row.status === "active") return "low";
  return "medium";
}

const urgencyColor: Record<string, string> = {
  critical: "text-red-400",
  high: "text-amber-400",
  medium: "text-[var(--muted)]",
  low: "text-[var(--ok)]",
};

export default async function OpsCoveragePage() {
  if ((await getDevPreviewArea()) === "staff") {
    return <DevRoutePreview title="Coverage" homeHref="/ops/dashboard" />;
  }

  const supabase = await createClient();
  const from = new Date();
  from.setDate(from.getDate() - 1);

  const { data, error } = await supabase
    .from("shifts")
    .select(
      `
      id, client_id, worker_id, start_at, end_at, status,
      clients ( full_name, suburb, address ),
      worker:profiles!worker_id ( full_name )
    `
    )
    .gte("start_at", from.toISOString())
    .order("start_at", { ascending: true })
    .limit(60);

  if (error) return <p className="text-red-400">{error.message}</p>;

  const rows = (data ?? []).map((r) => {
    const clients = one(r.clients as unknown as { full_name: string; suburb?: string | null } | { full_name: string; suburb?: string | null }[] | null);
    const worker = one(r.worker as unknown as { full_name: string | null } | { full_name: string | null }[] | null);
    const base = { ...r, clients, worker };
    return { ...base, urgency: urgencyFor(base) };
  });

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Coverage</h1>
      <p className="text-sm text-[var(--muted)]">Upcoming shifts with fill status. Open a row to send offers to workers.</p>
      <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-[var(--card)] text-[var(--muted)]">
            <tr>
              <th className="px-3 py-2 font-medium">When</th>
              <th className="px-3 py-2 font-medium">Client</th>
              <th className="px-3 py-2 font-medium">Worker</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Priority</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-[var(--border)]/80 hover:bg-[var(--card)]/50">
                <td className="px-3 py-2 whitespace-nowrap">
                  <Link href={`/ops/shifts/${row.id}`} className="text-[var(--accent)] hover:underline">
                    {new Date(row.start_at).toLocaleString()}
                  </Link>
                </td>
                <td className="px-3 py-2">{row.clients?.full_name ?? "—"}</td>
                <td className="px-3 py-2">{row.worker?.full_name ?? "—"}</td>
                <td className="px-3 py-2">{row.status}</td>
                <td className={`px-3 py-2 font-medium capitalize ${urgencyColor[row.urgency] ?? ""}`}>{row.urgency}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 ? <p className="text-[var(--muted)]">No shifts in this window.</p> : null}
    </div>
  );
}
