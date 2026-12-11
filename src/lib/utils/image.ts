import imageCompression from "browser-image-compression";
import { randomId } from "./id";

export const LIMITS = {
  avatar: 1 * 1024 * 1024,
  photo: 5 * 1024 * 1024,
  sticker: 512 * 1024,
};

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export function validateImageFile(file: File, maxBytes = LIMITS.photo): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return "Format harus JPG, PNG, WebP, atau GIF.";
  if (file.size > maxBytes) return `Ukuran maksimal ${Math.round(maxBytes / 1024 / 1024)} MB.`;
  return null;
}

export interface ProcessedImage {
  full: Blob;
  thumb: Blob;
  width: number;
  height: number;
}

/**
 * Compress → WebP → thumbnail. Runs fully in the browser so
 * storage quota stays small (target 250–500 KB full / 50–100 KB thumb).
 */
export async function processImage(file: File, opts?: { maxDim?: number }): Promise<ProcessedImage> {
  const maxDim = opts?.maxDim ?? 1600;
  const compressed = await imageCompression(file, {
    maxSizeMB: 0.45,
    maxWidthOrHeight: maxDim,
    useWebWorker: true,
    fileType: "image/webp",
    initialQuality: 0.8,
  });
  const bmp = await createImageBitmap(compressed);
  const thumb = await makeThumb(bmp, 400);
  const full = await bmpToWebp(bmp, 0.82);
  const out = { full, thumb, width: bmp.width, height: bmp.height };
  bmp.close();
  return out;
}

async function makeThumb(bmp: ImageBitmap, maxDim: number): Promise<Blob> {
  const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bmp.width * scale));
  canvas.height = Math.max(1, Math.round(bmp.height * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("thumbnail failed"))), "image/webp", 0.75)
  );
}

function bmpToWebp(bmp: ImageBitmap, quality: number): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = bmp.width;
  canvas.height = bmp.height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bmp, 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("webp failed"))), "image/webp", quality)
  );
}

/** familyId/userId/imageId.webp storage layout required by the spec. */
export function photoStoragePath(familyId: string, userId: string, imageId = randomId()): string {
  return `${familyId}/${userId}/${imageId}.webp`;
}
