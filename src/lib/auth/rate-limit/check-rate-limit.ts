import { countRecentAttempts } from "./count-recent-attempts";

export interface RateLimitKey {
  key: string;
  limit: number;
  windowMs: number;
}

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSeconds: number };

// Checks each key in order and stops at the first one that has reached its limit.
// Read-only: it does not record an attempt. retryAfterSeconds is an upper bound (the full window).
export async function checkRateLimit(keys: RateLimitKey[]): Promise<RateLimitResult> {
  for (const { key, limit, windowMs } of keys) {
    const count = await countRecentAttempts(key, windowMs);
    if (count >= limit) {
      return { ok: false, retryAfterSeconds: Math.ceil(windowMs / 1000) };
    }
  }
  return { ok: true };
}
