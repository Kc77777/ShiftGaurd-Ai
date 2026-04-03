import { isDevLoginBypassEnabled } from "@/lib/dev-login-bypass";

/** Shown only on `/login` when SHIFTGUARD_DEV_LOGIN_BYPASS=true (server env). */
export function DevLoginBypassPanel() {
  if (!isDevLoginBypassEnabled()) return null;

  return (
    <div className="rounded-xl border border-amber-900/40 bg-amber-950/25 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-amber-200/90">Local UI preview</p>
      <p className="mt-1 text-xs text-amber-200/70">Bypasses Supabase on this machine only. No API session — other pages show placeholders unless you sign in for real.</p>
      <div className="mt-3 flex flex-col gap-2">
        <form action="/auth/dev-login-bypass" method="post">
          <input type="hidden" name="area" value="worker" />
          <button
            type="submit"
            className="w-full rounded-lg border border-amber-800/60 bg-amber-950/30 py-2.5 text-sm text-amber-50 transition hover:bg-amber-950/50"
          >
            Preview worker area
          </button>
        </form>
        <form action="/auth/dev-login-bypass" method="post">
          <input type="hidden" name="area" value="staff" />
          <button
            type="submit"
            className="w-full rounded-lg border border-amber-800/60 bg-amber-950/30 py-2.5 text-sm text-amber-50 transition hover:bg-amber-950/50"
          >
            Preview staff area
          </button>
        </form>
      </div>
    </div>
  );
}
