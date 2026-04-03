import Link from "next/link";
import { redirect } from "next/navigation";
import { getPortalSession } from "@/lib/auth";
import { DevPreviewBanner } from "@/components/DevPreviewBanner";
import { SignOutButton } from "@/components/SignOutButton";

const nav = [
  { href: "/w/dashboard", label: "Home" },
  { href: "/w/shifts", label: "Shifts" },
  { href: "/w/offers", label: "Offers" },
  { href: "/w/alerts", label: "Alerts" },
];

export default async function WorkerLayout({ children }: { children: React.ReactNode }) {
  const session = await getPortalSession();
  if (!session) redirect("/login?next=/w/dashboard");
  if (session.area !== "worker") redirect("/ops/dashboard");

  return (
    <div className="min-h-screen">
      <header className="border-b border-[var(--border)] bg-[var(--card)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-6">
            <span className="font-semibold text-[var(--accent)]">ShiftGuard</span>
            <nav className="flex flex-wrap gap-1">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-md px-2.5 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--accent-muted)] hover:text-[var(--foreground)]"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-[var(--muted)]">{session.profile?.full_name ?? session.email ?? "Worker"}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-6">
        {session.devPreview ? <DevPreviewBanner /> : null}
        {children}
      </div>
    </div>
  );
}
