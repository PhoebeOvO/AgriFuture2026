import { promises as fs } from "fs";
import path from "path";
import { ipfsClient } from "~~/utils/simpleNFT/ipfs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const hasPinataKeys =
      Boolean(process.env.PINATA_API_KEY) &&
      Boolean(process.env.PINATA_SECRET_API_KEY) &&
      process.env.PINATA_API_KEY !== "your_pinata_api_key_here" &&
      process.env.PINATA_SECRET_API_KEY !== "your_pinata_secret_key_here";

    if (hasPinataKeys) {
      const res = await ipfsClient.add(JSON.stringify(body));
      return Response.json({ ...res, uri: `ipfs://${res.path}`, storage: "pinata" });
    }

    const id =
      typeof (globalThis as any).crypto?.randomUUID === "function"
        ? (globalThis as any).crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

    const dir = path.join(process.cwd(), ".local-metadata");
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, `${id}.json`), JSON.stringify(body, null, 2), "utf-8");

    const origin = request.headers.get("origin") || "http://localhost:3000";
    const uri = `${origin}/api/local-metadata/${id}`;

    return Response.json({ path: uri, uri, storage: "local" });
  } catch (error) {
    const msg = String((error as any)?.message ?? "Error adding to ipfs");
    return Response.json({ error: msg }, { status: 500 });
  }
}
