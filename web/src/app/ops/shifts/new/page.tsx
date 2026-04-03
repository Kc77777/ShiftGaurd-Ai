import { DevRoutePreview } from "@/components/DevRoutePreview";
import { getDevPreviewArea } from "@/lib/dev-login-bypass";
import { createClient } from "@/lib/supabase/server";
import { NewShiftForm } from "./NewShiftForm";

export default async function NewShiftPage() {
  if ((await getDevPreviewArea()) === "staff") {
    return <DevRoutePreview title="New shift" homeHref="/ops/dashboard" />;
  }

  const supabase = await createClient();
  const [{ data: clients }, { data: workers }] = await Promise.all([
    supabase.from("clients").select("id, full_name").order("full_name", { ascending: true }).limit(300),
    supabase.from("profiles").select("id, full_name").eq("role", "worker").order("full_name", { ascending: true }).limit(300),
  ]);

  const cList = clients ?? [];
  const wList = workers ?? [];

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">New shift</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Creates a shift in your organisation (same RLS as mobile coordinator tools).</p>
      </div>
      <NewShiftForm clients={cList} workers={wList} />
    </div>
  );
}
