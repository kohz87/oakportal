import { checkRateLimit, type RateLimitKey } from "@/lib/auth/rate-limit/check-rate-limit";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";
import type { RateRule } from "@/lib/auth/rate-limit/limits";
import { clientIp } from "@/lib/http/client-ip";
import { hashAccessToken } from "@/server/esigning/public/hash-access-token";
import { HOUR_MS } from "@/lib/time/ms-constants";

// Its own allowance: autosaves never use up the consent, sign or decline allowance (esign:post*).
const TOKEN_RULE: RateRule = { limit: 600, windowMs: HOUR_MS };
const IP_RULE: RateRule = { limit: 3000, windowMs: HOUR_MS };

// Counts every draft save on a signing link, per token hash and per client IP. Called before the body is read.
export async function allowDraftSave(token: string, headers: Headers): Promise<boolean> {
  const keys: RateLimitKey[] = [{ key: "esign:save:" + hashAccessToken(token), ...TOKEN_RULE }];
  const ip = clientIp(headers);
  if (ip) keys.push({ key: "esign:save-ip:" + ip, ...IP_RULE });
  const result = await checkRateLimit(keys);
  for (const { key } of keys) await recordAttempt(key);
  return result.ok;
}
