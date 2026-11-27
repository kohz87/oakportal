import { consumeRateLimit } from "@/lib/auth/rate-limit/consume-rate-limit";
import { hashFormToken } from "@/server/forms/hash-form-token";
import { FORM_VIEW_IP_RATE_RULE, FORM_VIEW_RATE_RULE } from "./form-view-rate-rules";
import { hashViewAddress } from "./hash-view-address";

// Says whether one more view may be counted for this address and form, and takes a slot of each allowance atomically (the
// check and the record are one step per key, so parallel requests cannot all pass at the limit). A caller with no address
// gets only the per-form limit. The key holds a salted hash, never the address. The id must be the canonical public id.
export async function checkFormViewRate(ip: string | undefined, publicId: string): Promise<boolean> {
  if (ip && !(await consumeRateLimit("form:view:ip:" + hashViewAddress(ip, publicId), FORM_VIEW_IP_RATE_RULE.limit, FORM_VIEW_IP_RATE_RULE.windowMs))) {
    return false;
  }
  return consumeRateLimit("form:view:all:" + hashFormToken(publicId), FORM_VIEW_RATE_RULE.limit, FORM_VIEW_RATE_RULE.windowMs);
}
