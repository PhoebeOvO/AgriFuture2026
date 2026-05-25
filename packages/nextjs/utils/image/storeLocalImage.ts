import { createHash, randomUUID } from "crypto";
import fs from "fs/promises";
import path from "path";

export type ImageIndexEntry = {
  filename: string;
  contentType: string;
  sha256: `0x${string}`;
  createdAt: number;
};

export type SaveLocalImageResult = {
  imageId: string;
  imageUrl: string;
  imageHash: `0x${string}`;
};

const STORE_DIR = path.join(process.cwd(), ".local-image-store");
const FILES_DIR = path.join(STORE_DIR, "files");
const INDEX_PATH = path.join(STORE_DIR, "index.json");

export async function ensureImageStore(): Promise<void> {
  await fs.mkdir(FILES_DIR, { recursive: true });
  try {
    await fs.access(INDEX_PATH);
  } catch {
    await fs.writeFile(INDEX_PATH, JSON.stringify({}, null, 2), "utf8");
  }
}

function guessExt(fileName: string | undefined, contentType: string | undefined) {
  const safeName = typeof fileName === "string" ? fileName : "";
  const lastDot = safeName.lastIndexOf(".");
  if (lastDot !== -1 && lastDot < safeName.length - 1) {
    const ext = safeName.slice(lastDot + 1).toLowerCase();
    if (/^[a-z0-9]+$/.test(ext)) return ext;
  }
  switch (contentType) {
    case "image/png":
      return "png";
    case "image/jpeg":
      return "jpg";
    case "image/webp":
      return "webp";
    case "image/gif":
      return "gif";
    case "image/svg+xml":
      return "svg";
    default:
      return "bin";
  }
}

/**
 * Saves an image to the same local store as `POST /api/image/upload`.
 */
export async function saveLocalImage(
  file: File,
  options?: { maxBytes?: number },
): Promise<SaveLocalImageResult> {
  if (!file.type?.startsWith("image/")) {
    throw new Error("Only image files are supported");
  }
  const arrayBuffer = await file.arrayBuffer();
  if (options?.maxBytes !== undefined && arrayBuffer.byteLength > options.maxBytes) {
    throw new Error(`Image too large (max ${Math.round(options.maxBytes / 1024 / 1024)}MB)`);
  }

  await ensureImageStore();
  const buffer = Buffer.from(arrayBuffer);
  const sha256Hex = createHash("sha256").update(buffer).digest("hex");
  const sha256 = `0x${sha256Hex}` as const;

  const id = randomUUID();
  const ext = guessExt(file.name, file.type);
  const filename = `${id}.${ext}`;
  const fullPath = path.join(FILES_DIR, filename);
  await fs.writeFile(fullPath, buffer);

  const rawIndex = await fs.readFile(INDEX_PATH, "utf8");
  const index = (rawIndex ? JSON.parse(rawIndex) : {}) as Record<string, ImageIndexEntry>;
  index[id] = {
    filename,
    contentType: file.type || "application/octet-stream",
    sha256,
    createdAt: Date.now(),
  };
  await fs.writeFile(INDEX_PATH, JSON.stringify(index, null, 2), "utf8");

  return {
    imageId: id,
    imageUrl: `/api/image/${id}`,
    imageHash: sha256,
  };
}
