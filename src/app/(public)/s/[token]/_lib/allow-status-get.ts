import { checkRateLimit, type RateLimitKey } from "@/lib/auth/rate-limit/check-rate-limit";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";
import type { RateRule } from "@/lib/auth/rate-limit/limits";
import { clientIp } from "@/lib/http/client-ip";
import { hashAccessToken } from "@/server/esigning/public/hash-access-token";
import { HOUR_MS } from "@/lib/time/ms-constants";

// Its own allowance for the finish screen's status polls, so polling never uses up another allowance.
const TOKEN_RULE: RateRule = { limit: 240, windowMs: HOUR_MS };
const IP_RULE: RateRule = { limit: 1200, windowMs: HOUR_MS };

// Counts every status poll on a signing link, per token hash and per client IP.
export async function allowStatusGet(token: string, headers: Headers): Promise<boolean> {
  const keys: RateLimitKey[] = [{ key: "esign:status:" + hashAccessToken(token), ...TOKEN_RULE }];
  const ip = clientIp(headers);
  if (ip) keys.push({ key: "esign:status-ip:" + ip, ...IP_RULE });
  const result = await checkRateLimit(keys);
  for (const { key } of keys) await recordAttempt(key);
  return result.ok;
}
