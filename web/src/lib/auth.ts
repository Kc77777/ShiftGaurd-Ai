import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/lib/portal-role";
import { mapProfileToPortalArea } from "@/lib/portal-role";
import { resolvePortalSession, type PortalSessionResult } from "@/lib/dev-login-bypass";

export type { PortalArea, ProfileRow } from "@/lib/portal-role";
export type { PortalSessionResult };
export { homePathForArea, mapProfileToPortalArea, staffNavLabel } from "@/lib/portal-role";

export async function getPortalSession(): Promise<PortalSessionResult | null> {
  return resolvePortalSession(async () => {
    try {
      const supabase = await createClient();
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();
      if (error || !user) return null;

      const { data: profile } = await supabase.from("profiles").select("id, organization_id, full_name, role").eq("id", user.id).maybeSingle();

      const row = (profile as ProfileRow | null) ?? null;
      const area = mapProfileToPortalArea(row?.role ?? undefined);

      return {
        userId: user.id,
        email: user.email,
        profile: row,
        area,
      };
    } catch {
      return null;
    }
  });
}
