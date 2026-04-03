import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE_AREA, COOKIE_LOGIN, type DevPreviewArea, isDevLoginBypassEnabled } from "@/lib/dev-login-bypass";
import { homePathForArea } from "@/lib/portal-role";

export async function POST(request: Request) {
  if (!isDevLoginBypassEnabled()) {
    return NextResponse.json({ error: "Dev login bypass is disabled." }, { status: 403 });
  }

  let area: DevPreviewArea | null = null;
  const ct = request.headers.get("content-type") ?? "";
  if (ct.includes("application/json")) {
    const body = (await request.json()) as { area?: string };
    if (body.area === "worker" || body.area === "staff") area = body.area;
  } else {
    const form = await request.formData();
    const v = String(form.get("area") ?? "");
    if (v === "worker" || v === "staff") area = v;
  }

  if (!area) {
    return NextResponse.json({ error: "Invalid area." }, { status: 400 });
  }

  const jar = await cookies();
  jar.set(COOKIE_LOGIN, "1", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 8 });
  jar.set(COOKIE_AREA, area, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 8 });

  const next = new URL(request.url);
  const redirectTo = next.searchParams.get("redirect") ?? homePathForArea(area === "worker" ? "worker" : "staff");
  return NextResponse.redirect(new URL(redirectTo, request.url));
}
