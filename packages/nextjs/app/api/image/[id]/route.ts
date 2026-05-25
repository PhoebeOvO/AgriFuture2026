import fs from "fs/promises";
import path from "path";
import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ImageIndexEntry = {
  filename: string;
  contentType: string;
  sha256: `0x${string}`;
  createdAt: number;
};

const STORE_DIR = path.join(process.cwd(), ".local-image-store");
const FILES_DIR = path.join(STORE_DIR, "files");
const INDEX_PATH = path.join(STORE_DIR, "index.json");

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id) return new Response("Not found", { status: 404 });
  try {
    const rawIndex = await fs.readFile(INDEX_PATH, "utf8");
    const index = (rawIndex ? JSON.parse(rawIndex) : {}) as Record<string, ImageIndexEntry>;
    const entry = index[id];
    if (!entry) return new Response("Not found", { status: 404 });
    const filePath = path.join(FILES_DIR, entry.filename);
    const buffer = await fs.readFile(filePath);
    return new Response(buffer, {
      headers: {
        "Content-Type": entry.contentType || "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Image-Hash": entry.sha256,
      },
    });
  } catch (e) {
    return new Response("Not found", { status: 404 });
  }
}
