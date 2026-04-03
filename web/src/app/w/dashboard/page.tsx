import Link from "next/link";
import { getDevPreviewArea } from "@/lib/dev-login-bypass";
import { createClient } from "@/lib/supabase/server";

export default async function WorkerDashboardPage() {
  if ((await getDevPreviewArea()) === "worker") {
    return (
      <div className="flex flex-col gap-8">
        <div>
          <h1 className="text-2xl font-semibold">Welcome back</h1>
          <p className="mt-1 text-[var(--muted)]">Preview worker · North team</p>
        </div>
        <div className="rounded-xl border border-amber-900/40 bg-amber-950/20 px-4 py-3">
          <p className="text-sm text-amber-100">
            You have <strong>1</strong> pending shift offer.
          </p>
          <Link href="/w/offers" className="mt-2 inline-block text-sm font-medium text-amber-300 underline-offset-2 hover:underline">
            Review offers
          </Link>
        </div>
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-medium">Upcoming shifts</h2>
            <Link href="/w/shifts" className="text-sm text-[var(--accent)] hover:underline">
              View all
            </Link>
          </div>
          <ul className="flex flex-col gap-2">
            <li>
              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3">
                <span className="font-medium">Sample client · Morning visit</span>
                <span className="text-sm text-[var(--muted)]">Tomorrow · 09:00 · scheduled</span>
              </div>
            </li>
            <li>
              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3">
                <span className="font-medium">Sample client · Evening</span>
                <span className="text-sm text-[var(--muted)]">Fri · 17:00 · scheduled</span>
              </div>
            </li>
          </ul>
        </section>
      </div>
    );
  }

  let supabase: Awaited<ReturnType<typeof createClient>>;
  try {
    supabase = await createClient();
  } catch {
    return null;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setDate(end.getDate() + 14);

  const [{ data: shifts }, { count: offerCount }, { data: profile }] = await Promise.all([
    supabase
      .from("shifts")
      .select("id, start_at, status, clients ( full_name )")
      .eq("worker_id", user.id)
      .gte("start_at", start.toISOString())
      .lte("start_at", end.toISOString())
      .order("start_at", { ascending: true })
      .limit(8),
    supabase
      .from("shift_offers")
      .select("*", { count: "exact", head: true })
      .eq("worker_id", user.id)
      .eq("status", "pending"),
    supabase.from("profiles").select("full_name, team_name").eq("id", user.id).maybeSingle(),
  ]);

  const list = shifts ?? [];
  const offers = offerCount ?? 0;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Welcome back</h1>
        <p className="mt-1 text-[var(--muted)]">
          {profile?.full_name ?? "Team member"}
          {profile?.team_name ? ` · ${profile.team_name}` : ""}
        </p>
      </div>

      {offers > 0 ? (
        <div className="rounded-xl border border-amber-900/40 bg-amber-950/20 px-4 py-3">
          <p className="text-sm text-amber-100">
            You have <strong>{offers}</strong> pending shift offer{offers === 1 ? "" : "s"}.
          </p>
          <Link href="/w/offers" className="mt-2 inline-block text-sm font-medium text-amber-300 underline-offset-2 hover:underline">
            Review offers
          </Link>
        </div>
      ) : null}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-medium">Upcoming shifts</h2>
          <Link href="/w/shifts" className="text-sm text-[var(--accent)] hover:underline">
            View all
          </Link>
        </div>
        {list.length === 0 ? (
          <p className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 text-sm text-[var(--muted)]">No shifts in the next two weeks.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {list.map((row) => {
              const c = row.clients as { full_name?: string } | { full_name?: string }[] | null;
              const name = Array.isArray(c) ? c[0]?.full_name : c?.full_name;
              return (
                <li key={row.id}>
                  <Link
                    href={`/w/shifts/${row.id}`}
                    className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 transition hover:border-[var(--accent)]"
                  >
                    <span className="font-medium">{name ?? "Shift"}</span>
                    <span className="text-sm text-[var(--muted)]">
                      {new Date(row.start_at).toLocaleString(undefined, {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      · {row.status}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
