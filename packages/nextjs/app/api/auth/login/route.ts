import { NextRequest, NextResponse } from "next/server";
import { findUserByEmail, getUserDisplayName } from "~~/services/DB/users";
import { getAuthCookieBase } from "~~/utils/auth/session";
import { normalizeEmail, verifyPassword } from "~~/utils/auth/password";
import { ROLE_LABELS } from "~~/utils/auth/roles";
import { AUTH_COOKIE_NAME, signAuthToken } from "~~/utils/auth/token";
import { sendLoginSuccessEmail } from "~~/utils/email/sendLoginSuccessEmail";

function getClientIp(request: NextRequest): string | undefined {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip") ?? undefined;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { email?: unknown; password?: unknown; lang?: unknown };
    const email = typeof body.email === "string" ? normalizeEmail(body.email) : "";
    const password = typeof body.password === "string" ? body.password : "";
    const lang: "zh" | "en" = body.lang === "en" ? "en" : "zh";

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password required" }, { status: 400 });
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const displayName = getUserDisplayName(user);

    const token = await signAuthToken({
      userId: user._id.toHexString(),
      email: user.email,
      role: user.role,
      username: displayName,
    });

    const res = NextResponse.json({
      ok: true,
      user: {
        id: user._id.toHexString(),
        email: user.email,
        role: user.role,
        username: displayName,
      },
    });
    res.cookies.set(AUTH_COOKIE_NAME, token, getAuthCookieBase());

    void sendLoginSuccessEmail({
      to: user.email,
      username: displayName,
      roleLabel: ROLE_LABELS[user.role][lang],
      lang,
      clientIp: getClientIp(request),
    }).catch(err => console.error("[email] login notification failed:", err));

    return res;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Login failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
