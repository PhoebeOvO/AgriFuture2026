import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "~~/utils/auth/token";
import { getAuthCookieBase } from "~~/utils/auth/session";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE_NAME, "", { ...getAuthCookieBase(), maxAge: 0 });
  return res;
}
