import { SignJWT, jwtVerify } from "jose";
import type { UserRole } from "~~/utils/auth/roles";
import { isUserRole } from "~~/utils/auth/roles";

export const AUTH_COOKIE_NAME = "agrifuture_auth";

function getSecretKey(): Uint8Array {
  const s = process.env.JWT_SECRET?.trim();
  if (!s) {
    throw new Error("Missing JWT_SECRET environment variable");
  }
  return new TextEncoder().encode(s);
}

export type SessionUser = {
  id: string;
  email: string;
  role: UserRole;
  /** Shown in the nav as 用户名（身份） */
  username: string;
};

export async function signAuthToken(data: {
  userId: string;
  email: string;
  role: UserRole;
  username: string;
}): Promise<string> {
  return new SignJWT({
    email: data.email,
    role: data.role,
    username: data.username,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(data.userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifyAuthToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    const sub = payload.sub;
    const email = typeof payload.email === "string" ? payload.email : "";
    const role = payload.role;
    let username = typeof payload.username === "string" ? payload.username.trim() : "";
    if (!username && email) {
      username = email.split("@")[0] ?? "";
    }
    if (!sub || !email || !isUserRole(role) || !username) return null;
    return { id: sub, email, role, username };
  } catch {
    return null;
  }
}
