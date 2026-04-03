import Link from "next/link";

export function DevRoutePreview({ title, homeHref }: { title: string; homeHref: string }) {
  return (
    <div className="rounded-xl border border-dashed border-amber-900/50 bg-amber-950/15 p-8 text-center">
      <p className="font-medium text-amber-100/90">Preview · {title}</p>
      <p className="mt-2 text-sm text-[var(--muted)]">This screen loads real data only when signed in with Supabase.</p>
      <Link href={homeHref} className="mt-4 inline-block text-sm text-[var(--accent)] hover:underline">
        Back to home
      </Link>
    </div>
  );
}
