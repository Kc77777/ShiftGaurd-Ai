import { DevRoutePreview } from "@/components/DevRoutePreview";
import { getDevPreviewArea } from "@/lib/dev-login-bypass";
import { createClient } from "@/lib/supabase/server";

export default async function OpsWorkersPage() {
  if ((await getDevPreviewArea()) === "staff") {
    return <DevRoutePreview title="Team roster" homeHref="/ops/dashboard" />;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, team_name")
    .order("full_name", { ascending: true, nullsFirst: false })
    .limit(400);

  if (error) return <p className="text-red-400">{error.message}</p>;

  const rows = data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Team roster</h1>
      <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-[var(--card)] text-[var(--muted)]">
            <tr>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">Email</th>
              <th className="px-3 py-2 font-medium">Role</th>
              <th className="px-3 py-2 font-medium">Team</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-[var(--border)]/80">
                <td className="px-3 py-2">{row.full_name ?? "—"}</td>
                <td className="px-3 py-2 text-[var(--muted)]">{row.email ?? "—"}</td>
                <td className="px-3 py-2">{row.role ?? "—"}</td>
                <td className="px-3 py-2 text-[var(--muted)]">{row.team_name ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
