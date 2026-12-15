import type { NextRequest } from "next/server";
import { getCollections } from "@/lib/db/collections";
import { isDatabaseConfigured } from "@/lib/db/mongodb";
import { checkRateLimit as checkInMemoryRateLimit } from "@/lib/utils";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  storage: "mongodb" | "memory";
}

export function extractClientKey(req: NextRequest, userId?: string): string {
  if (userId) return `uid:${userId}`;
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return `ip:${realIp}`;
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    // Take rightmost non-empty value if proxy appends true client IP, or first as fallback
    const parts = forwarded
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const chosen = parts[parts.length - 1] || parts[0];
    if (chosen) return `ip:${chosen}`;
  }
  return "ip:unknown";
}

/**
 * Durable sliding/fixed-window rate limiter backed by MongoDB Atlas TTL collection
 * (`rateLimits` with automatic `expireAt` TTL deletion). Safely falls back to
 * in-memory throttling when MongoDB is not configured (e.g. unit tests or unconfigured dev).
 */
export async function checkDurableRateLimit(
  req: NextRequest,
  scope: string,
  maxRequests = 10,
  windowMs = 60_000,
  userId?: string
): Promise<RateLimitResult> {
  const clientKey = extractClientKey(req, userId);
  const nowMs = Date.now();
  const windowBucket = Math.floor(nowMs / windowMs);
  const compositeKey = `${scope}:${clientKey}:${windowBucket}`;
  const resetAt = (windowBucket + 1) * windowMs;

  if (!isDatabaseConfigured()) {
    const mem = checkInMemoryRateLimit(compositeKey, maxRequests, windowMs);
    return { ...mem, storage: "memory" };
  }

  try {
    const cols = await getCollections();
    const expireAt = new Date(resetAt + 5_000);
    const doc = await cols.rateLimits.findOneAndUpdate(
      { key: compositeKey },
      {
        $inc: { count: 1 },
        $setOnInsert: {
          key: compositeKey,
          expireAt,
          createdAt: new Date(nowMs),
        },
      },
      { upsert: true, returnDocument: "after" }
    );

    const count = doc?.count ?? 1;
    if (count > maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetAt,
        storage: "mongodb",
      };
    }

    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - count),
      resetAt,
      storage: "mongodb",
    };
  } catch (err) {
    console.warn(
      "[RateLimit] MongoDB rate-limit check failed, using memory fallback:",
      err instanceof Error ? err.message : "Unknown error"
    );
    const mem = checkInMemoryRateLimit(compositeKey, maxRequests, windowMs);
    return { ...mem, storage: "memory" };
  }
}
