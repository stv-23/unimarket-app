import crypto from "crypto";
import { env } from "@/lib/config/env";
import { RateLimitError } from "./errors";

interface RateLimitBucket {
  timestamps: number[];
}

const globalRateStore = globalThis as unknown as {
  __unimarketRateLimits?: Map<string, RateLimitBucket>;
};

const buckets = globalRateStore.__unimarketRateLimits ?? new Map<string, RateLimitBucket>();
if (!globalRateStore.__unimarketRateLimits) {
  globalRateStore.__unimarketRateLimits = buckets;
}

export interface RateLimitOptions {
  /** Logical route or action identifier (e.g. "auth:login") */
  namespace: string;
  /** Maximum allowed requests inside `windowMs` */
  maxRequests: number;
  /** Sliding time window in milliseconds */
  windowMs: number;
}

const SAFE_IP_CHARS_REGEX = /^[0-9a-fA-F.:]+$/;

/**
 * Extracts and sanitizes a best-effort client IP from standard proxy headers.
 * Rejects malformed values containing delimiters (`*`, spaces, CRLF) to prevent key injection.
 */
export function getClientIp(req: Request): string {
  const candidates = [
    req.headers.get("x-real-ip")?.trim(),
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim(),
  ];

  for (const candidate of candidates) {
    if (candidate && candidate.length <= 45 && SAFE_IP_CHARS_REGEX.test(candidate)) {
      return candidate;
    }
  }
  return "unknown";
}

/**
 * Produces a collision-resistant SHA-256 key so untrusted IP or subject inputs
 * can never inject Redis/cache delimiters (`:`, `*`, newlines).
 */
export function buildRateKey(req: Request, options: RateLimitOptions, subject?: string): string {
  const ip = getClientIp(req);
  const digest = crypto
    .createHash("sha256")
    .update(JSON.stringify([options.namespace, ip, subject ?? ""]))
    .digest("hex");

  const safeNamespace = options.namespace.replace(/[^a-zA-Z0-9_-]/g, "_");
  return `${safeNamespace}:${digest}`;
}

/**
 * Enforces an in-memory sliding-window rate limit per client IP and namespace.
 * Throws `RateLimitError` when the threshold is exceeded.
 */
export function enforceRateLimit(req: Request, options: RateLimitOptions, subject?: string): void {
  const key = buildRateKey(req, options, subject);
  const now = Date.now();
  const windowStart = now - options.windowMs;

  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => ts > windowStart);

  if (bucket.timestamps.length >= options.maxRequests) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
    buckets.set(key, bucket);
    throw new RateLimitError(retryAfterSeconds);
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);

  if (buckets.size > 5000) {
    for (const [entryKey, entry] of buckets.entries()) {
      const valid = entry.timestamps.filter((ts) => ts > windowStart);
      if (valid.length === 0) {
        buckets.delete(entryKey);
      } else {
        entry.timestamps = valid;
      }
    }
  }
}

/**
 * Distributed rate limiter backed by Upstash Redis REST API when configured,
 * falling back seamlessly to the in-memory sliding-window limiter.
 */
export async function enforceRateLimitAsync(
  req: Request,
  options: RateLimitOptions,
  subject?: string
): Promise<void> {
  const redis = env.upstashRedis;
  if (!redis.isConfigured) {
    enforceRateLimit(req, options, subject);
    return;
  }

  const key = `ratelimit:${buildRateKey(req, options, subject)}`;
  try {
    const res = await fetch(`${redis.url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redis.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", key],
        ["PEXPIRE", key, String(options.windowMs), "NX"],
        ["PTTL", key],
      ]),
    });

    if (!res.ok) {
      enforceRateLimit(req, options, subject);
      return;
    }

    const results = (await res.json()) as Array<{ result?: number }>;
    const count = Number(results?.[0]?.result ?? 0);
    const ttlMs = Number(results?.[2]?.result ?? options.windowMs);

    if (count > options.maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((ttlMs > 0 ? ttlMs : options.windowMs) / 1000));
      throw new RateLimitError(retryAfterSeconds);
    }
  } catch (error) {
    if (error instanceof RateLimitError) throw error;
    // Fallback gracefully on transient Redis failure
    enforceRateLimit(req, options, subject);
  }
}
