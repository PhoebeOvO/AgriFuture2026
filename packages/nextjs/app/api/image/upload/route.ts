import { NextRequest } from "next/server";
import { saveLocalImage } from "~~/utils/image/storeLocalImage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return Response.json({ error: "No file provided" }, { status: 400 });
    }
    const result = await saveLocalImage(file);
    return Response.json({
      imageId: result.imageId,
      imageHash: result.imageHash,
      imageUrl: result.imageUrl,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Image upload failed";
    const status = message.includes("Only image") || message.includes("too large") ? 400 : 500;
    console.error("Image upload error:", error);
    return Response.json({ error: message }, { status });
  }
}
