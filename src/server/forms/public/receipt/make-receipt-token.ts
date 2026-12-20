import { createHmac } from "node:crypto";
import { deriveSubkey } from "@/lib/crypto/derive-subkey";
import { RECEIPT_TTL_MS, type ReceiptScope } from "./receipt-scope";

// A token for one response of one form, in one scope: <scope>.<submissionId>.<expiresAtSec>.<mac>. The mac is HMAC-SHA256 (base64url) under a
// subkey of its own, over the scope, the form, the response and the expiry, so the token works for that response only.
export function makeReceiptToken(input: { formId: string; submissionId: string; scope: ReceiptScope; nowMs: number }): string {
  const expiresAtSec = Math.floor((input.nowMs + RECEIPT_TTL_MS[input.scope]) / 1000);
  const message = "form-receipt:" + input.scope + ":" + input.formId + ":" + input.submissionId + "." + expiresAtSec;
  const mac = createHmac("sha256", deriveSubkey("form-receipt")).update(message).digest("base64url");
  return input.scope + "." + input.submissionId + "." + expiresAtSec + "." + mac;
}
