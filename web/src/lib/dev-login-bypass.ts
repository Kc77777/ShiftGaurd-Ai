import { cookies } from "next/headers";
import type { PortalArea, ProfileRow } from "@/lib/portal-role";
import { mapProfileToPortalArea } from "@/lib/portal-role";

export const COOKIE_LOGIN = "sg_dev_login";
export const COOKIE_AREA = "sg_dev_area";

/** Server-only. Set SHIFTGUARD_DEV_LOGIN_BYPASS=true in web/.env.local */
export function isDevLoginBypassEnabled(): boolean {
  return process.env.SHIFTGUARD_DEV_LOGIN_BYPASS === "true";
}

export type DevPreviewArea = "worker" | "staff";

export async function getDevPreviewArea(): Promise<DevPreviewArea | null> {
  if (!isDevLoginBypassEnabled()) return null;
  const jar = await cookies();
  if (jar.get(COOKIE_LOGIN)?.value !== "1") return null;
  const a = jar.get(COOKIE_AREA)?.value;
  if (a === "worker" || a === "staff") return a;
  return null;
}

export type PortalSessionResult = {
  userId: string;
  email: string | undefined;
  profile: ProfileRow | null;
  area: PortalArea | null;
  devPreview?: true;
};

/** Prefer a real Supabase session; otherwise allow cookie-based UI preview when env is on. */
export async function resolvePortalSession(
  getSupabaseSession: () => Promise<PortalSessionResult | null>
): Promise<PortalSessionResult | null> {
  const live = await getSupabaseSession();
  if (live) return live;

  if (!isDevLoginBypassEnabled()) return null;

  const jar = await cookies();
  if (jar.get(COOKIE_LOGIN)?.value !== "1") return null;
  const areaRaw = jar.get(COOKIE_AREA)?.value;
  const area: PortalArea | null = areaRaw === "worker" ? "worker" : areaRaw === "staff" ? "staff" : null;
  if (!area) return null;

  const profile: ProfileRow =
    area === "worker"
      ? {
          id: "00000000-0000-4000-8000-000000000001",
          organization_id: null,
          full_name: "Preview worker",
          role: "worker",
        }
      : {
          id: "00000000-0000-4000-8000-000000000002",
          organization_id: null,
          full_name: "Preview admin",
          role: "org_admin",
        };

  return {
    userId: profile.id,
    email: area === "worker" ? "preview.worker@local" : "preview.admin@local",
    profile,
    area: mapProfileToPortalArea(profile.role ?? undefined),
    devPreview: true,
  };
}
