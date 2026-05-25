import { NextRequest } from "next/server";

type DiseaseEngine = "general_rich" | "general_simple" | "paddy" | "sugarcane" | "general_ai";
type Lang = "en" | "zh";

const ENGINE_CONFIG: Record<
  DiseaseEngine,
  {
    baseUrlEnv: string;
    defaultBaseUrl?: string;
    path: string;
  }
> = {
  general_rich: { baseUrlEnv: "DISEASE_GENERAL_RICH_URL", defaultBaseUrl: "http://127.0.0.1:5005", path: "/submit" },
  general_simple: { baseUrlEnv: "DISEASE_GENERAL_SIMPLE_URL", defaultBaseUrl: "http://127.0.0.1:5005", path: "/predict" },
  paddy: { baseUrlEnv: "DISEASE_PADDY_URL", defaultBaseUrl: "http://127.0.0.1:5005", path: "/submit_paddy" },
  sugarcane: { baseUrlEnv: "DISEASE_SUGARCANE_URL", defaultBaseUrl: "http://127.0.0.1:5005", path: "/submit_sugarcane" },
  general_ai: { baseUrlEnv: "DISEASE_GENERAL_AI_URL", defaultBaseUrl: "http://127.0.0.1:5005", path: "/submit_ai" },
};

function getEngine(value: unknown): DiseaseEngine {
  if (
    value === "general_simple" ||
    value === "paddy" ||
    value === "sugarcane" ||
    value === "general_rich" ||
    value === "general_ai"
  )
    return value;
  return "general_rich";
}

function joinUrl(baseUrl: string, path: string) {
  const base = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}${p}`;
}

function humanizeLabel(label: string) {
  return label.replaceAll("___", " / ").replaceAll("_", " ").trim();
}

function decodeBase64Image(input: string): { bytes: Uint8Array; mime: string } | null {
  const trimmed = input.trim();
  const m = /^data:(.+?);base64,(.+)$/.exec(trimmed);
  const mime = m?.[1] ?? "image/jpeg";
  const b64 = m?.[2] ?? trimmed;
  try {
    const buf = Buffer.from(b64, "base64");
    return { bytes: new Uint8Array(buf), mime };
  } catch {
    return null;
  }
}

function getLang(value: unknown): Lang {
  return value === "zh" ? "zh" : "en";
}

export async function POST(request: NextRequest) {
  try {
    let engine: DiseaseEngine = "general_rich";
    let image: File | null = null;
    let lang: Lang = "en";
    let crop: string = "";

    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const body = (await request.json()) as any;
      engine = getEngine(body?.engine);
      lang = getLang(body?.lang);
      crop = typeof body?.crop === "string" ? body.crop : "";

      const encoded = typeof body?.image === "string" ? body.image : null;
      if (encoded) {
        const decoded = decodeBase64Image(encoded);
        if (decoded) {
          const blob = new Blob([decoded.bytes], { type: decoded.mime });
          image = new File([blob], "image", { type: decoded.mime });
        }
      }
    } else {
      const formData = await request.formData();
      engine = getEngine(formData.get("engine"));
      lang = getLang(formData.get("lang"));
      crop = String(formData.get("crop") ?? "");
      image = (formData.get("image") as File | null) ?? (formData.get("file") as File | null);
    }

    if (!image) {
      return Response.json({ error: "No image provided", engine, raw: null }, { status: 400 });
    }

    const config = ENGINE_CONFIG[engine];
    const envBaseUrl = process.env[config.baseUrlEnv];
    const candidates = [config.defaultBaseUrl, envBaseUrl].filter(Boolean) as string[];

    if (!candidates.length) {
      return Response.json(
        { error: `Missing backend URL. Set ${config.baseUrlEnv} in Next.js environment variables.`, engine, raw: null },
        { status: 500 },
      );
    }

    const upstreamFormData = new FormData();
    upstreamFormData.append("image", image, image.name || "image");
    upstreamFormData.append("lang", lang);
    if (crop) {
      upstreamFormData.append("crop", crop);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60_000);
    let upstreamResponse: Response | null = null;
    let targetUrl: string | null = null;
    try {
      for (const baseUrl of candidates) {
        const url = joinUrl(baseUrl, config.path);
        try {
          const res = await fetch(url, {
            method: "POST",
            body: upstreamFormData,
            signal: controller.signal,
          });
          upstreamResponse = res;
          targetUrl = url;
          break;
        } catch (e: any) {
          const isAbort = e?.name === "AbortError";
          if (isAbort) {
            return Response.json(
              { error: "Upstream timed out", engine, targetUrl: url, raw: null },
              { status: 504 },
            );
          }
          continue;
        }
      }
    } finally {
      clearTimeout(timeoutId);
    }

    if (!upstreamResponse || !targetUrl) {
      return Response.json(
        { error: "Upstream unreachable", engine, targetUrl: joinUrl(candidates[0], config.path), raw: null },
        { status: 502 },
      );
    }

    const text = await upstreamResponse.text();
    let raw: any = null;
    try {
      raw = text ? JSON.parse(text) : null;
    } catch {
      raw = text;
    }

    if (!upstreamResponse.ok) {
      return Response.json(
        { error: "Upstream prediction failed", engine, targetUrl, upstreamStatus: upstreamResponse.status, raw },
        { status: 502 },
      );
    }

    const normalized = (() => {
      if (engine === "general_simple" && raw?.prediction) {
        return { prediction: humanizeLabel(String(raw.prediction)) };
      }
      if (engine === "general_rich" && raw?.title) {
        return { prediction: String(raw.title) };
      }
      if ((engine === "paddy" || engine === "sugarcane" || engine === "general_ai") && raw?.prediction) {
        return { prediction: String(raw.prediction), details: raw?.details ?? null };
      }
      if (raw?.prediction) return { prediction: String(raw.prediction) };
      return {};
    })();

    return Response.json({ engine, lang, ...normalized, raw });
  } catch (error: any) {
    const isAbort = error?.name === "AbortError";
    return Response.json(
      { error: isAbort ? "Prediction timed out" : "Prediction failed", raw: null },
      { status: isAbort ? 504 : 500 },
    );
  }
}
