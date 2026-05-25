import { MongoServerError } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { insertUser } from "~~/services/DB/users";
import { hashPassword, isStrongEnoughPassword, isValidEmail, normalizeEmail } from "~~/utils/auth/password";
import { isUserRole } from "~~/utils/auth/roles";
import { isValidUsername, normalizeUsername, usernameKey } from "~~/utils/auth/username";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      email?: unknown;
      password?: unknown;
      role?: unknown;
      username?: unknown;
    };

    const email = typeof body.email === "string" ? normalizeEmail(body.email) : "";
    const password = typeof body.password === "string" ? body.password : "";
    const usernameRaw = typeof body.username === "string" ? body.username : "";
    const role = body.role;

    if (!email || !isValidEmail(email)) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }
    if (!isStrongEnoughPassword(password)) {
      return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
    }
    if (!isUserRole(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }
    if (!isValidUsername(usernameRaw)) {
      return NextResponse.json(
        { error: "Username must be 2–32 characters (letters, numbers, _, -, Chinese)" },
        { status: 400 },
      );
    }

    const uname = normalizeUsername(usernameRaw);
    const ukey = usernameKey(usernameRaw);

    const passwordHash = await hashPassword(password);
    const createdAt = new Date();
    const insertedId = await insertUser({
      email,
      passwordHash,
      role,
      username: uname,
      usernameKey: ukey,
      createdAt,
    });

    return NextResponse.json({
      ok: true,
      user: { id: insertedId.toHexString(), email, role, username: uname },
    });
  } catch (error: unknown) {
    if (error instanceof MongoServerError && error.code === 11000) {
      const dupEmail = error.keyPattern && "email" in error.keyPattern;
      if (dupEmail) {
        return NextResponse.json({ error: "Email already registered" }, { status: 409 });
      }
      return NextResponse.json({ error: "Username already taken" }, { status: 409 });
    }
    const message = error instanceof Error ? error.message : "Registration failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
