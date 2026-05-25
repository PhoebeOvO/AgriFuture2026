import { NextResponse } from "next/server";
import { findUserById, getUserDisplayName } from "~~/services/DB/users";
import { getSessionUser } from "~~/utils/auth/session";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store, no-cache, must-revalidate", Pragma: "no-cache" as const };

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ user: null }, { headers: noStore });
  }

  const doc = await findUserById(session.id);
  if (!doc) {
    return NextResponse.json({ user: null }, { headers: noStore });
  }

  const username = getUserDisplayName(doc);

  return NextResponse.json(
    {
      user: {
        id: session.id,
        email: doc.email,
        role: doc.role,
        username,
        avatarUrl: doc.avatarUrl ?? null,
      },
    },
    { headers: noStore },
  );
}
