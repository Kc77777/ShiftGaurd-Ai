import Link from "next/link";
import { redirect } from "next/navigation";
import { getPortalSession } from "@/lib/auth";
import { homePathForArea } from "@/lib/portal-role";
import { DevLoginBypassPanel } from "./ui/DevLoginBypassPanel";
import { LoginForm } from "./ui/LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const session = await getPortalSession();
  const params = await searchParams;
  if (session?.area) redirect(params.next ?? homePathForArea(session.area));

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-8 px-6 py-16">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">ShiftGuard</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Worker and operations sign-in</p>
      </div>
      {params.error === "auth" ? (
        <p className="rounded-lg border border-red-900/50 bg-red-950/30 px-3 py-2 text-sm text-red-200">Sign-in failed. Try again.</p>
      ) : null}
      <LoginForm nextPath={params.next} />
      <DevLoginBypassPanel />
      <p className="text-center text-xs text-[var(--muted)]">
        <Link href="/" className="underline-offset-2 hover:underline">
          Home
        </Link>
      </p>
    </main>
  );
}
