import Link from "next/link";
import { redirect } from "next/navigation";
import { getPortalSession, staffNavLabel } from "@/lib/auth";
import { DevPreviewBanner } from "@/components/DevPreviewBanner";
import { SignOutButton } from "@/components/SignOutButton";

const nav = [
  { href: "/ops/dashboard", label: "Dashboard" },
  { href: "/ops/coverage", label: "Coverage" },
  { href: "/ops/incidents", label: "Incidents" },
  { href: "/ops/workers", label: "Team" },
  { href: "/ops/clients", label: "Clients" },
  { href: "/ops/shifts/new", label: "New shift" },
];

export default async function OpsLayout({ children }: { children: React.ReactNode }) {
  const session = await getPortalSession();
  if (!session) redirect("/login?next=/ops/dashboard");
  if (session.area !== "staff") redirect("/w/dashboard");

  const label = staffNavLabel(session.profile?.role);

  return (
    <div className="min-h-screen">
      <header className="border-b border-[var(--border)] bg-[var(--card)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-wrap items-center gap-6">
            <span className="font-semibold text-[var(--accent)]">ShiftGuard</span>
            <span className="rounded-md bg-[var(--accent-muted)] px-2 py-0.5 text-xs text-[var(--foreground)]">{label}</span>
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
            <span className="text-sm text-[var(--muted)]">{session.profile?.full_name ?? session.email}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-6">
        {session.devPreview ? <DevPreviewBanner /> : null}
        {children}
      </div>
    </div>
  );
}
