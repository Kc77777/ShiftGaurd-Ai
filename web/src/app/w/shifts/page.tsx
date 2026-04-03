import Link from "next/link";
import { DevRoutePreview } from "@/components/DevRoutePreview";
import { getDevPreviewArea } from "@/lib/dev-login-bypass";
import { createClient } from "@/lib/supabase/server";
import { one } from "@/lib/embed";

export default async function WorkerShiftsPage() {
  if ((await getDevPreviewArea()) === "worker") {
    return <DevRoutePreview title="My shifts" homeHref="/w/dashboard" />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const from = new Date();
  from.setHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from("shifts")
    .select(
      `id, start_at, end_at, status, shift_type, notes,
      clients ( full_name, suburb, address, ndis_number )`
    )
    .eq("worker_id", user.id)
    .gte("start_at", from.toISOString())
    .order("start_at", { ascending: true })
    .limit(80);

  if (error) {
    return <p className="text-red-400">{error.message}</p>;
  }

  const rows = data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">My shifts</h1>
      {rows.length === 0 ? (
        <p className="text-[var(--muted)]">No upcoming shifts assigned to you.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((row) => {
            type Cl = { full_name: string; suburb?: string | null };
            const client = one(row.clients as unknown as Cl | Cl[] | null);
            return (
              <li key={row.id}>
                <Link
                  href={`/w/shifts/${row.id}`}
                  className="block rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 transition hover:border-[var(--accent)]"
                >
                  <div className="font-medium">{client?.full_name ?? "Shift"}</div>
                  <div className="mt-1 text-sm text-[var(--muted)]">
                    {new Date(row.start_at).toLocaleString()} → {new Date(row.end_at).toLocaleString()}
                  </div>
                  <div className="mt-1 text-xs text-[var(--muted)]">
                    {row.status}
                    {row.shift_type ? ` · ${row.shift_type}` : ""}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
