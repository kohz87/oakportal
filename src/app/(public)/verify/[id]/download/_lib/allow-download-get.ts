import { checkRateLimit, type RateLimitKey } from "@/lib/auth/rate-limit/check-rate-limit";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";
import type { RateRule } from "@/lib/auth/rate-limit/limits";
import { HOUR_MS } from "@/lib/time/ms-constants";

const IP_RULE: RateRule = { limit: 60, windowMs: HOUR_MS };
const CERTIFICATE_RULE: RateRule = { limit: 600, windowMs: HOUR_MS };

// Download requests in an hour, per client IP and per certificate. With no IP only the certificate key applies,
// so callers without an address never share one global bucket. Called before the certificate is read.
export async function allowDownloadGet(ip: string | undefined, certificateId: string): Promise<boolean> {
  const keys: RateLimitKey[] = [{ key: "verify:download-cert:" + certificateId, ...CERTIFICATE_RULE }];
  if (ip) keys.unshift({ key: "verify:download:" + ip, ...IP_RULE });
  const result = await checkRateLimit(keys);
  for (const { key } of keys) await recordAttempt(key);
  return result.ok;
}
