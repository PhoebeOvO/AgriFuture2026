import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const filePath = join(process.cwd(), "public", "app-icon.png");
  const icon = await readFile(filePath);
  const iconBytes = new Uint8Array(icon);

  return new NextResponse(iconBytes, {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=0, must-revalidate" },
  });
}
