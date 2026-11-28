import { checkRateLimit, type RateLimitKey } from "@/lib/auth/rate-limit/check-rate-limit";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";
import type { RateRule } from "@/lib/auth/rate-limit/limits";
import { clientIp } from "@/lib/http/client-ip";
import { hashAccessToken } from "@/server/esigning/public/hash-access-token";
import { HOUR_MS } from "@/lib/time/ms-constants";

const TOKEN_RULE: RateRule = { limit: 120, windowMs: HOUR_MS };
const IP_RULE: RateRule = { limit: 600, windowMs: HOUR_MS };

// Counts every POST on a signing link, per token hash and per client IP. With no IP only the token key applies,
// so callers without an address never share one bucket. Called before any body is read.
export async function allowLinkPost(token: string, headers: Headers): Promise<boolean> {
  const keys: RateLimitKey[] = [{ key: "esign:post:" + hashAccessToken(token), ...TOKEN_RULE }];
  const ip = clientIp(headers);
  if (ip) keys.push({ key: "esign:post-ip:" + ip, ...IP_RULE });
  const result = await checkRateLimit(keys);
  for (const { key } of keys) await recordAttempt(key);
  return result.ok;
}
