import { checkRateLimit } from "@/lib/auth/rate-limit/check-rate-limit";
import type { RateRule } from "@/lib/auth/rate-limit/limits";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";

// Upload posts allowed per client address in an hour, across every request link. Generous enough for an office behind
// one address, small enough to stop link guessing. Without a proxy header every caller shares the "unknown" address.
export const UPLOAD_IP_RATE_RULE: RateRule = { limit: 120, windowMs: 60 * 60 * 1000 };

// Records this post against the address and says whether it is still within the limit. Every post counts, so
// probing with unknown tokens is throttled too.
export async function checkUploadIpLimit(ip: string | undefined): Promise<boolean> {
  const key = "upload:ip:" + (ip ?? "unknown");
  const limit = await checkRateLimit([{ key, ...UPLOAD_IP_RATE_RULE }]);
  await recordAttempt(key);
  return limit.ok;
}
