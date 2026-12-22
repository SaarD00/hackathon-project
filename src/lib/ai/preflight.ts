import { fetchMutation } from "convex/nextjs";
import { api } from "../../../convex/_generated/api";
import { getAIConfig, PREFLIGHT_LIMITS } from "./config";
import type { AllowedImageMime, ImagePayload } from "./types";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, RateLimitBucket>();

export interface RateLimitCheckResult {
  allowed: boolean;
  reason: "ok" | "rpm_exceeded" | "rpd_exceeded";
  retryAfterMs: number;
  remainingRpm: number;
  remainingRpd: number;
  source: "convex" | "memory";
}

export interface PreflightValidationError {
  ok: false;
  code:
    | "INVALID_MIME_TYPE"
    | "INVALID_IMAGE_SIGNATURE"
    | "IMAGE_TOO_LARGE"
    | "PROMPT_TOO_LARGE"
    | "CODE_TOO_LARGE"
    | "EMPTY_REQUEST"
    | "RATE_LIMITED";
  message: string;
  status: 400 | 413 | 429;
  retryAfterMs?: number;
}

/**
 * Checks raw binary magic bytes so spoofed MIME headers are rejected.
 */
export function verifyImageMagicBytes(
  bytes: Uint8Array,
  mimeType: AllowedImageMime
): boolean {
  if (bytes.length < 12) return false;

  if (mimeType === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }

  if (mimeType === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  if (mimeType === "image/webp") {
    const riff =
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46;
    const webp =
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50;
    return riff && webp;
  }

  return false;
}

export function validateImageBuffer(
  bytes: Uint8Array,
  declaredMime: string
): ImagePayload | PreflightValidationError {
  const normalizedMime = declaredMime.toLowerCase().trim();
  const isAllowed = (PREFLIGHT_LIMITS.allowedMimeTypes as readonly string[]).includes(
    normalizedMime
  );
  if (!isAllowed) {
    return {
      ok: false,
      code: "INVALID_MIME_TYPE",
      message: `Unsupported image type "${declaredMime}". Allowed: image/png, image/jpeg, image/webp.`,
      status: 400,
    };
  }

  if (bytes.byteLength > PREFLIGHT_LIMITS.maxImageBytes) {
    return {
      ok: false,
      code: "IMAGE_TOO_LARGE",
      message: `Image exceeds ${Math.round(PREFLIGHT_LIMITS.maxImageBytes / (1024 * 1024))} MB limit. Resize client-side to max 1,280 px first.`,
      status: 413,
    };
  }

  const mimeType = normalizedMime as AllowedImageMime;
  if (!verifyImageMagicBytes(bytes, mimeType)) {
    return {
      ok: false,
      code: "INVALID_IMAGE_SIGNATURE",
      message: `Image bytes do not match declared MIME type "${mimeType}".`,
      status: 400,
    };
  }

  return {
    base64: Buffer.from(bytes).toString("base64"),
    mimeType,
    byteLength: bytes.byteLength,
  };
}

export function validateRequestTextLimits(params: {
  prompt: string;
  currentCode?: string | null;
  hasImage: boolean;
}): PreflightValidationError | null {
  const prompt = params.prompt.trim();
  const code = params.currentCode ?? "";

  if (!prompt && !params.hasImage) {
    return {
      ok: false,
      code: "EMPTY_REQUEST",
      message: "Provide a text prompt or attach a wireframe/canvas image.",
      status: 400,
    };
  }

  if (prompt.length > PREFLIGHT_LIMITS.maxPromptChars) {
    return {
      ok: false,
      code: "PROMPT_TOO_LARGE",
      message: `Prompt exceeds ${PREFLIGHT_LIMITS.maxPromptChars} characters.`,
      status: 413,
    };
  }

  if (code.length > PREFLIGHT_LIMITS.maxCurrentCodeChars) {
    return {
      ok: false,
      code: "CODE_TOO_LARGE",
      message: `Existing code exceeds ${PREFLIGHT_LIMITS.maxCurrentCodeChars} characters.`,
      status: 413,
    };
  }

  return null;
}

function checkMemoryRateLimit(
  projectKey: string,
  rpmLimit: number,
  rpdLimit: number
): RateLimitCheckResult {
  const now = Date.now();
  const minuteWindow = Math.floor(now / 60_000);
  const dayWindow = Math.floor(now / 86_400_000);
  const rpmKey = `${projectKey}:rpm:${minuteWindow}`;
  const rpdKey = `${projectKey}:rpd:${dayWindow}`;

  // Prune expired buckets opportunistically
  if (memoryBuckets.size > 500) {
    for (const [k, v] of memoryBuckets.entries()) {
      if (v.resetAt <= now) memoryBuckets.delete(k);
    }
  }

  const rpmBucket = memoryBuckets.get(rpmKey) ?? {
    count: 0,
    resetAt: (minuteWindow + 1) * 60_000,
  };
  const rpdBucket = memoryBuckets.get(rpdKey) ?? {
    count: 0,
    resetAt: (dayWindow + 1) * 86_400_000,
  };

  if (rpmBucket.count >= rpmLimit) {
    return {
      allowed: false,
      reason: "rpm_exceeded",
      retryAfterMs: Math.max(1_000, rpmBucket.resetAt - now),
      remainingRpm: 0,
      remainingRpd: Math.max(0, rpdLimit - rpdBucket.count),
      source: "memory",
    };
  }

  if (rpdBucket.count >= rpdLimit) {
    return {
      allowed: false,
      reason: "rpd_exceeded",
      retryAfterMs: Math.max(60_000, rpdBucket.resetAt - now),
      remainingRpm: Math.max(0, rpmLimit - rpmBucket.count),
      remainingRpd: 0,
      source: "memory",
    };
  }

  rpmBucket.count += 1;
  rpdBucket.count += 1;
  memoryBuckets.set(rpmKey, rpmBucket);
  memoryBuckets.set(rpdKey, rpdBucket);

  return {
    allowed: true,
    reason: "ok",
    retryAfterMs: 0,
    remainingRpm: Math.max(0, rpmLimit - rpmBucket.count),
    remainingRpd: Math.max(0, rpdLimit - rpdBucket.count),
    source: "memory",
  };
}

/**
 * Lightweight per-project dev rate limiter protecting Gemini Free Tier RPM/RPD caps.
 * Uses Convex `aiRateLimits` when available, gracefully falling back to in-memory windows.
 */
export async function checkDevRateLimit(
  projectId: string | undefined,
  convexToken?: string | null
): Promise<RateLimitCheckResult> {
  const cfg = getAIConfig();
  const projectKey = `project:${projectId?.trim() || "anon-dev"}`;

  if (process.env.NEXT_PUBLIC_CONVEX_URL) {
    try {
      const res = await fetchMutation(
        api.aiTelemetry.checkAndConsumeRateLimit,
        {
          projectKey,
          rpmLimit: cfg.rpmLimit,
          rpdLimit: cfg.rpdLimit,
        },
        convexToken ? { token: convexToken } : undefined
      );
      return {
        ...res,
        source: "convex",
      };
    } catch {
      // Fallback cleanly to in-memory limiter if Convex table isn't pushed yet
    }
  }

  return checkMemoryRateLimit(projectKey, cfg.rpmLimit, cfg.rpdLimit);
}

/** Exposed strictly for deterministic unit tests. */
export function __resetMemoryRateLimitsForTest(): void {
  memoryBuckets.clear();
}
