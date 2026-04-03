export function DevPreviewBanner() {
  return (
    <div className="mb-4 rounded-lg border border-amber-800/60 bg-amber-950/40 px-3 py-2 text-sm text-amber-100">
      <strong className="font-medium">UI preview</strong>
      <span className="text-amber-200/90"> — no live Supabase session. For layout checks only; use real sign-in for data.</span>
    </div>
  );
}
