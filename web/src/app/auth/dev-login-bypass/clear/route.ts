import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE_AREA, COOKIE_LOGIN } from "@/lib/dev-login-bypass";

/** Clears preview cookies after a real Supabase sign-in. */
export async function POST() {
  const jar = await cookies();
  jar.delete(COOKIE_LOGIN);
  jar.delete(COOKIE_AREA);
  return NextResponse.json({ ok: true });
}
