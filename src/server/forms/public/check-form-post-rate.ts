import { checkRateLimit } from "@/lib/auth/rate-limit/check-rate-limit";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";
import { hashFormToken } from "@/server/forms/hash-form-token";
import { FORM_IP_RATE_RULE, FORM_RATE_RULE } from "./form-rate-rules";

// Records this post against the address and the form, then says whether both are still within their limits.
// Runs before the body is read, so a throttled caller never makes the server read a large body.
export async function checkFormPostRate(ip: string | undefined, publicId: string): Promise<boolean> {
  const scope = hashFormToken(publicId);
  // No address, no per-address key: callers without one must not share a single bucket. The per-form limit still applies.
  const keys = [
    ...(ip ? [{ key: "form:ip:" + ip + ":" + scope, ...FORM_IP_RATE_RULE }] : []),
    { key: "form:all:" + scope, ...FORM_RATE_RULE },
  ];
  const result = await checkRateLimit(keys);
  for (const { key } of keys) await recordAttempt(key);
  return result.ok;
}
