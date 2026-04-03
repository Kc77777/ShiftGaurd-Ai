import { DevRoutePreview } from "@/components/DevRoutePreview";
import { getDevPreviewArea } from "@/lib/dev-login-bypass";
import { createClient } from "@/lib/supabase/server";

export default async function OpsClientsPage() {
  if ((await getDevPreviewArea()) === "staff") {
    return <DevRoutePreview title="Clients" homeHref="/ops/dashboard" />;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clients")
    .select("id, full_name, ndis_number, suburb, address")
    .order("full_name", { ascending: true })
    .limit(200);

  if (error) return <p className="text-red-400">{error.message}</p>;

  const rows = data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Clients</h1>
      <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-[var(--card)] text-[var(--muted)]">
            <tr>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">NDIS</th>
              <th className="px-3 py-2 font-medium">Location</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-[var(--border)]/80">
                <td className="px-3 py-2">{row.full_name}</td>
                <td className="px-3 py-2 text-[var(--muted)]">{row.ndis_number ?? "—"}</td>
                <td className="px-3 py-2 text-[var(--muted)]">
                  {[row.suburb, row.address].filter(Boolean).join(" · ") || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
