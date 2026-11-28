import { checkRateLimit, type RateLimitKey } from "@/lib/auth/rate-limit/check-rate-limit";
import type { RateRule } from "@/lib/auth/rate-limit/limits";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";
import { clientIp } from "@/lib/http/client-ip";
import { hashAccessToken } from "@/server/esigning/public/hash-access-token";
import { HOUR_MS } from "@/lib/time/ms-constants";

const TOKEN_RULE: RateRule = { limit: 300, windowMs: HOUR_MS };
const IP_RULE: RateRule = { limit: 1200, windowMs: HOUR_MS };

// Counts every GET of a signing file, per link token and per client IP. With no IP only the token key applies.
export async function allowLinkGet(token: string, headers: Headers): Promise<boolean> {
  const keys: RateLimitKey[] = [{ key: "esign:get:" + hashAccessToken(token), ...TOKEN_RULE }];
  const ip = clientIp(headers);
  if (ip) keys.push({ key: "esign:get-ip:" + ip, ...IP_RULE });
  const result = await checkRateLimit(keys);
  for (const { key } of keys) await recordAttempt(key);
  return result.ok;
}
