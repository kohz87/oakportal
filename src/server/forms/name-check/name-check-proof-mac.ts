import { createHmac } from "node:crypto";
import { deriveSubkey } from "@/lib/crypto/derive-subkey";
import { normalizeCompanyName } from "./normalize-company-name";

// HMAC-SHA256 (base64url) of one check's proof under a subkey of its own. The message is a JSON array, so no two different
// inputs can give the same text.
export function nameCheckProofMac(formId: string, fieldKey: string, name: string, expiresAtSec: number): string {
  const message = JSON.stringify(["form-name-check", formId, fieldKey, normalizeCompanyName(name), expiresAtSec]);
  return createHmac("sha256", deriveSubkey("form-name-check")).update(message).digest("base64url");
}
