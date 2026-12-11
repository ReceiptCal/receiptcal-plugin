import type { JsonObject, UploadedImageTransport } from "./types.js";

/**
 * Photos a host hands to a tool (ChatGPT passes attached files as
 * `{ download_url, file_id, mime_type?, file_name? }` through `openai/fileParams`). Shared by the
 * hosted Worker and the local connector so both upload photos the same way.
 * Uses only web-standard APIs so it runs in Workers and Node.
 */

/** Matches the Worker's meal-photo limit (MAX_MEAL_IMAGE_BYTES). */
export const MAX_UPLOADED_IMAGE_BYTES = 4 * 1024 * 1024;

export const UPLOADED_IMAGE_SCHEMA: JsonObject = {
  type: "object",
  description: "The photo the user attached. Pass the file the host provides; never invent a URL.",
  properties: {
    download_url: { type: "string", minLength: 8, maxLength: 4_096 },
    file_id: { type: "string", minLength: 1, maxLength: 200 },
    mime_type: { type: "string", maxLength: 200 },
    file_name: { type: "string", maxLength: 500 },
  },
  // OpenAI's documented file-param shape: download_url and file_id required,
  // mime_type and file_name optional. Submission is refused otherwise.
  required: ["download_url", "file_id"],
  additionalProperties: false,
};

export class UploadedImageError extends Error {
  constructor(message: string, readonly status = 400, readonly code = "uploaded_image_invalid") {
    super(message);
  }
}

export type UploadedImage = { bytes: Uint8Array<ArrayBuffer>; contentType: string; name: string };

function sniffImageType(bytes: Uint8Array): string | undefined {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (bytes.length >= 8 && bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (bytes.length >= 12 && ascii(4, 8) === "ftyp" && /^(heic|heix|hevc|heim|heis|mif1|msf1)$/.test(ascii(8, 12))) {
    return "image/heic";
  }
  return undefined;
}

const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/heic": "heic",
};

export function uploadedImageUrl(value: unknown): URL {
  const raw = value && typeof value === "object" ? (value as JsonObject).download_url : undefined;
  if (typeof raw !== "string") throw new UploadedImageError("Attach a photo to use this tool.");
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UploadedImageError("The attached photo link is not valid. Attach the photo again.");
  }
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new UploadedImageError("The attached photo must come from a secure (https) link.");
  }
  return url;
}

async function readBounded(response: Response, limit: number): Promise<Uint8Array<ArrayBuffer>> {
  const declared = Number(response.headers.get("content-length") ?? "");
  if (Number.isFinite(declared) && declared > limit) {
    throw new UploadedImageError("Use a photo smaller than 4 MB.", 413, "uploaded_image_too_large");
  }
  if (!response.body) return new Uint8Array(new ArrayBuffer(0));
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel().catch(() => undefined);
      throw new UploadedImageError("Use a photo smaller than 4 MB.", 413, "uploaded_image_too_large");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(new ArrayBuffer(total));
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

/** Downloads the attached photo with a size cap and checks it really is an image. */
export async function fetchUploadedImage(
  value: unknown,
  fetchImpl: typeof fetch,
  timeoutMs = 20_000,
): Promise<UploadedImage> {
  const url = uploadedImageUrl(value);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetchImpl(url.toString(), { method: "GET", signal: controller.signal, redirect: "follow" });
  } catch (error) {
    clearTimeout(timer);
    if (error instanceof Error && error.name === "AbortError") {
      throw new UploadedImageError("The attached photo took too long to download. Try again.", 504, "uploaded_image_timeout");
    }
    throw new UploadedImageError("The attached photo could not be downloaded. Attach it again.", 502, "uploaded_image_unavailable");
  }
  try {
    if (!response.ok) {
      throw new UploadedImageError(
        "The attached photo link has expired or is unavailable. Attach the photo again.",
        response.status === 404 || response.status === 403 ? 410 : 502,
        "uploaded_image_unavailable",
      );
    }
    const bytes = await readBounded(response, MAX_UPLOADED_IMAGE_BYTES);
    if (bytes.byteLength === 0) throw new UploadedImageError("The attached photo is empty.");
    const contentType = sniffImageType(bytes);
    if (!contentType) throw new UploadedImageError("Attach a PNG, JPEG, HEIC or WebP photo.", 415, "uploaded_image_type");
    return { bytes, contentType, name: `photo.${EXTENSIONS[contentType]}` };
  } finally {
    clearTimeout(timer);
  }
}

export type UploadedImageRequest = {
  api: "v1" | "v2";
  path: string;
  headers: Record<string, string>;
  body: ArrayBuffer;
};

/**
 * Builds the same multipart request the apps send: receipts go to
 * /api/v1/receipts/analyze, meal photos to /api/v2/scans/meal/log.
 * The body is serialized up front so it carries an exact Content-Length,
 * which the meal-photo route requires.
 */
export async function uploadedImageRequest(
  transport: UploadedImageTransport,
  image: UploadedImage,
  args: JsonObject,
  newId: () => string = () => crypto.randomUUID(),
): Promise<UploadedImageRequest> {
  const form = new FormData();
  form.append("image", new File([image.bytes], image.name, { type: image.contentType }));
  const headers: Record<string, string> = {};
  let api: UploadedImageRequest["api"] = "v1";
  let path = "/receipts/analyze";
  if (transport.target === "meal") {
    const scanId = newId().toLowerCase();
    form.append("scan_id", scanId);
    if (typeof args.captured_at === "string") form.append("captured_at", args.captured_at);
    headers["X-ReceiptCal-Scan-Id"] = scanId;
    api = "v2";
    path = "/scans/meal/log";
  }
  const encoded = new Response(form);
  const contentType = encoded.headers.get("content-type");
  if (contentType) headers["Content-Type"] = contentType;
  return { api, path, headers, body: await encoded.arrayBuffer() };
}
