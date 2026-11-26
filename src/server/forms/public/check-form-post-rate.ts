import { checkRateLimit } from "@/lib/auth/rate-limit/check-rate-limit";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";
import { hashFormToken } from "@/server/forms/hash-form-token";
import { FORM_GLOBAL_IP_RATE_RULE, FORM_IP_RATE_RULE, FORM_RATE_RULE } from "./form-rate-rules";

// Says whether this post is within the address, address-wide and form limits, and records it only when it is: a refused
// post adds nothing, so a throttled caller cannot grow the table. The caller resolves the public id first, so an unknown
// id records nothing either. Runs before the body is read, so a throttled caller never makes the server read a large body.
export async function checkFormPostRate(ip: string | undefined, publicId: string): Promise<boolean> {
  const scope = hashFormToken(publicId);
  // No address, no per-address keys: callers without one must not share a single bucket. The per-form limit still applies.
  const keys = [
    ...(ip
      ? [
          { key: "form:ip:" + ip + ":" + scope, ...FORM_IP_RATE_RULE },
          { key: "form:ip:" + ip, ...FORM_GLOBAL_IP_RATE_RULE },
        ]
      : []),
    { key: "form:all:" + scope, ...FORM_RATE_RULE },
  ];
  const result = await checkRateLimit(keys);
  if (!result.ok) return false;
  for (const { key } of keys) await recordAttempt(key);
  return true;
}
