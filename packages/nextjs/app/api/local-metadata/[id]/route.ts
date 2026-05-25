import { promises as fs } from "fs";
import path from "path";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!id) return Response.json({ error: "Missing id" }, { status: 400 });

    if (!/^[a-zA-Z0-9_-]{6,}$/.test(id)) {
      return Response.json({ error: "Invalid id" }, { status: 400 });
    }

    const filePath = path.join(process.cwd(), ".local-metadata", `${id}.json`);
    const content = await fs.readFile(filePath, "utf-8");
    const json = JSON.parse(content);
    return Response.json(json);
  } catch {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
}
