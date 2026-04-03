import { getSupabaseClient } from "@/lib/supabase";
import type { UserRole } from "@/types/domain";

function mapProfileRole(r: string | null | undefined): UserRole | null {
  if (!r) return null;
  const x = r.toLowerCase();
  if (x === "org_admin") return "admin";
  if (x === "supervisor") return "manager";
  if (x === "worker" || x === "coordinator" || x === "manager" || x === "admin") return x as UserRole;
  return "worker";
}

/** Signed in but no routable role (missing profile / RLS) vs signed out. */
export async function resolveAuthRoutingState(): Promise<{
  role: UserRole | null;
  signedIn: boolean;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) return { role: null, signedIn: false };

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) return { role: null, signedIn: false };

  const { data: row } = await supabase.from("profiles").select("role").eq("id", session.user.id).maybeSingle();
  const fromProfile = mapProfileRole(row?.role as string | undefined);
  const fromMeta = mapProfileRole(session.user.user_metadata?.role as string | undefined);
  const role = fromProfile ?? fromMeta;
  return { role, signedIn: true };
}

export async function resolveSessionRole(): Promise<UserRole | null> {
  const { role } = await resolveAuthRoutingState();
  return role;
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase is not configured (check .env URL and anon key)." };

  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/**
 * After a successful password sign-in, allow only worker + org admin on mobile.
 * Coordinators and managers must use the web portal.
 */
export async function completeStaffSignIn(): Promise<{ ok: true } | { ok: false; error: string }> {
  const { role, signedIn } = await resolveAuthRoutingState();
  if (!signedIn) return { ok: false, error: "Sign-in did not complete. Try again." };
  if (role === "coordinator" || role === "manager") {
    await signOut();
    return {
      ok: false,
      error:
        "Coordinator and manager accounts use the ShiftGuard web portal. This app is for support workers and organisation admins only.",
    };
  }
  if (role !== "worker" && role !== "admin") {
    await signOut();
    return { ok: false, error: "This account type cannot sign in here. Contact your organisation." };
  }
  return { ok: true };
}

export async function requestPasswordReset(
  email: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase is not configured (check .env URL and anon key)." };

  const redirectTo =
    process.env.EXPO_PUBLIC_PASSWORD_RESET_REDIRECT_URL?.trim() ||
    process.env.EXPO_PUBLIC_WEB_PORTAL_URL?.trim() ||
    undefined;

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), redirectTo ? { redirectTo } : undefined);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** Legacy manager-portal sign-in (unused in mobile UI; kept for tooling). */
export async function signInManagerPortal(
  email: string,
  password: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const base = await signInWithEmailPassword(email, password);
  if (!base.ok) return base;

  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase is not configured." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    await supabase.auth.signOut();
    return { ok: false, error: "Unable to read signed-in user." };
  }

  const { data: row } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  const raw = (row?.role as string | undefined)?.trim();
  const r = mapProfileRole(raw);
  if (r !== "manager" && r !== "admin") {
    await supabase.auth.signOut();
    const hint = !row
      ? "There is no row in public.profiles for your account. Add one (id = auth user uuid) with organization_id and role = manager or admin."
      : raw == null || raw === ""
        ? "Your profile row exists but role is empty. In Supabase SQL: update public.profiles set role = 'manager' where id = '<your auth user uuid>'."
        : `Your profile role is "${raw}". Allowed here: manager, supervisor, admin, org_admin. Update public.profiles.role in Supabase.`;
    return { ok: false, error: `Manager portal: ${hint}` };
  }
  return { ok: true };
}

export async function signOut(): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) await supabase.auth.signOut();
}

/**
 * Supabase sign-up (web/onboarding flows). Mobile signup screen redirects to portal.
 */
export async function signUpWithEmailPassword(params: {
  email: string;
  password: string;
  fullName: string;
  role: "worker" | "coordinator";
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase is not configured (check .env URL and anon key)." };

  const orgId = process.env.EXPO_PUBLIC_DEV_ORG_ID?.trim();
  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: { full_name: params.fullName.trim(), role: params.role },
    },
  });
  if (error) return { ok: false, error: error.message };

  const userId = data.user?.id;
  if (orgId && userId) {
    const { error: insErr } = await supabase.from("profiles").insert({
      id: userId,
      organization_id: orgId,
      full_name: params.fullName.trim(),
      email: params.email.trim(),
      role: params.role,
    });
    if (insErr) return { ok: false, error: insErr.message };
  }

  return { ok: true };
}
