import { checkRateLimit } from "@/lib/auth/rate-limit/check-rate-limit";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";
import { hashFormToken } from "@/server/forms/hash-form-token";
import { FORM_VIEW_IP_RATE_RULE, FORM_VIEW_RATE_RULE } from "./form-view-rate-rules";
import { hashViewAddress } from "./hash-view-address";

// Says whether one more view may be counted for this address and form, and records it only when it may. A caller with no
// address gets only the per-form limit. The key holds a salted hash, never the address.
export async function checkFormViewRate(ip: string | undefined, publicId: string): Promise<boolean> {
  const keys = [
    ...(ip ? [{ key: "form:view:ip:" + hashViewAddress(ip, publicId), ...FORM_VIEW_IP_RATE_RULE }] : []),
    { key: "form:view:all:" + hashFormToken(publicId), ...FORM_VIEW_RATE_RULE },
  ];
  if (!(await checkRateLimit(keys)).ok) return false;
  for (const { key } of keys) await recordAttempt(key);
  return true;
}
