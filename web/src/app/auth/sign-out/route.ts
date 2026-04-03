import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE_AREA, COOKIE_LOGIN } from "@/lib/dev-login-bypass";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const jar = await cookies();
  jar.delete(COOKIE_LOGIN);
  jar.delete(COOKIE_AREA);

  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    /* Supabase not configured */
  }

  return NextResponse.redirect(new URL("/login", request.url));
}
