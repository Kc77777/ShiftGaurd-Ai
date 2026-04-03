import { getDevPreviewArea } from "@/lib/dev-login-bypass";
import { createClient } from "@/lib/supabase/server";

export default async function OpsDashboardPage() {
  if ((await getDevPreviewArea()) === "staff") {
    const stats = [
      { label: "Shifts today", value: 12 },
      { label: "Coverage gaps", value: 2 },
      { label: "Open incidents", value: 1 },
      { label: "Urgent incidents", value: 0 },
    ];
    return (
      <div className="flex flex-col gap-8">
        <div>
          <h1 className="text-2xl font-semibold">Operations</h1>
          <p className="mt-1 text-[var(--muted)]">Sample numbers for layout preview only.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
              <div className="text-sm text-[var(--muted)]">{s.label}</div>
              <div className="mt-2 text-3xl font-semibold tabular-nums">{s.value}</div>
            </div>
          ))}
        </div>
        <ul className="list-disc space-y-2 pl-5 text-sm text-[var(--muted)]">
          <li>Review coverage and send offers from an open shift&apos;s page.</li>
        </ul>
      </div>
    );
  }

  let supabase: Awaited<ReturnType<typeof createClient>>;
  try {
    supabase = await createClient();
  } catch {
    return null;
  }

  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);

  const [{ count: shiftsToday }, { count: uncovered }, { count: openIncidents }, { count: urgentNeeds }] = await Promise.all([
    supabase.from("shifts").select("*", { count: "exact", head: true }).gte("start_at", start.toISOString()).lte("start_at", end.toISOString()),
    supabase
      .from("shifts")
      .select("*", { count: "exact", head: true })
      .gte("start_at", start.toISOString())
      .lte("start_at", end.toISOString())
      .or("status.eq.unfilled,worker_id.is.null"),
    supabase.from("incidents").select("*", { count: "exact", head: true }).neq("status", "resolved"),
    supabase.from("incidents").select("*", { count: "exact", head: true }).in("severity", ["high", "critical"]).neq("status", "resolved"),
  ]);

  const stats = [
    { label: "Shifts today", value: shiftsToday ?? 0 },
    { label: "Coverage gaps", value: uncovered ?? 0 },
    { label: "Open incidents", value: openIncidents ?? 0 },
    { label: "Urgent incidents", value: urgentNeeds ?? 0 },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Operations</h1>
        <p className="mt-1 text-[var(--muted)]">Live counts for your organisation (same data as the mobile manager view).</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
            <div className="text-sm text-[var(--muted)]">{s.label}</div>
            <div className="mt-2 text-3xl font-semibold tabular-nums">{s.value}</div>
          </div>
        ))}
      </div>
      <ul className="list-disc space-y-2 pl-5 text-sm text-[var(--muted)]">
        {(uncovered ?? 0) > 0 ? <li>Review coverage and send offers from an open shift&apos;s page.</li> : null}
        {(urgentNeeds ?? 0) > 0 ? <li>High or critical incidents need follow-up.</li> : null}
        {(uncovered ?? 0) === 0 && (openIncidents ?? 0) === 0 ? <li>No critical staffing flags from these metrics.</li> : null}
      </ul>
    </div>
  );
}
