import { NextRequest, NextResponse } from "next/server";
import { updateUserAvatar } from "~~/services/DB/users";
import { getSessionUser } from "~~/utils/auth/session";
import { saveLocalImage } from "~~/utils/image/storeLocalImage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const { imageUrl } = await saveLocalImage(file, { maxBytes: MAX_AVATAR_BYTES });
    const ok = await updateUserAvatar(session.id, imageUrl);
    if (!ok) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, avatarUrl: imageUrl });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Upload failed";
    const status =
      message.includes("Only image") || message.includes("too large") || message.includes("large")
        ? 400
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
