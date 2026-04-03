import { redirect } from "next/navigation";
import { getPortalSession } from "@/lib/auth";
import { homePathForArea } from "@/lib/portal-role";

export default async function HomePage() {
  const session = await getPortalSession();
  if (!session) redirect("/login");
  if (!session.area) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-6">
        <h1 className="text-xl font-semibold">Account not ready</h1>
        <p className="text-[var(--muted)]">
          Your profile has no recognised role. Ask an administrator to set your role in Supabase.
        </p>
      </main>
    );
  }
  redirect(homePathForArea(session.area));
}
