"use client";

export interface ResizeImageOptions {
  maxLongEdge?: number;
  preferredType?: "image/webp" | "image/png";
  quality?: number;
}

const DEFAULT_MAX_LONG_EDGE = 1280;

/**
 * Client-side Stage 0 pre-flight image resizer.
 * Downscales canvas/wireframe uploads so the longest edge is <= 1,280 px
 * before sending them to the server (saving Free Tier TPM/bandwidth).
 */
export async function resizeImageForAI(
  source: Blob,
  options: ResizeImageOptions = {}
): Promise<Blob> {
  const maxLongEdge = options.maxLongEdge ?? DEFAULT_MAX_LONG_EDGE;
  const preferredType = options.preferredType ?? "image/webp";
  const quality = options.quality ?? 0.9;

  if (typeof window === "undefined") {
    return source;
  }

  const bitmap = await loadImageBitmap(source);
  const srcWidth = bitmap.width;
  const srcHeight = bitmap.height;

  const longEdge = Math.max(srcWidth, srcHeight);
  const scale = longEdge > maxLongEdge ? maxLongEdge / longEdge : 1;

  // If already within size cap and in an allowed MIME type, return original blob
  if (
    scale === 1 &&
    (source.type === "image/png" ||
      source.type === "image/webp" ||
      source.type === "image/jpeg")
  ) {
    if ("close" in bitmap && typeof bitmap.close === "function") {
      bitmap.close();
    }
    return source;
  }

  const targetWidth = Math.max(1, Math.round(srcWidth * scale));
  const targetHeight = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    if ("close" in bitmap && typeof bitmap.close === "function") {
      bitmap.close();
    }
    return source;
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);

  if ("close" in bitmap && typeof bitmap.close === "function") {
    bitmap.close();
  }

  const encoded = await canvasToBlob(canvas, preferredType, quality);
  if (encoded) return encoded;

  // Fallback to PNG if browser does not encode WebP
  const pngFallback = await canvasToBlob(canvas, "image/png", 1);
  return pngFallback ?? source;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function loadImageBitmap(
  blob: Blob
): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    return await createImageBitmap(blob);
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Failed to decode image for resizing."));
      img.src = url;
    });
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}
