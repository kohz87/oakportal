import { createHash } from "node:crypto";

// Fingerprint of a contact's identity at decision time: canonical name, ID hash and email/phone values.
// A later change to either contact shows up as a different fingerprint.
export function identityFingerprint(canonicalName: string | null, idNumberHash: string | null, values: string[]): string {
  const payload = JSON.stringify([canonicalName ?? "", idNumberHash ?? "", [...values].sort()]);
  return createHash("sha256").update(payload).digest("hex");
}
