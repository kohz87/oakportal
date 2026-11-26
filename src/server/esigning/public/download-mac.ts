import { createHmac } from "node:crypto";

// The signature of a download link: HMAC-SHA256 over the artifact id and the expiry, with a domain prefix so it can
// never be confused with the signing-session cookie signature made with the same key.
export function downloadMac(key: Buffer, artifactId: string, expiresAtSec: number): string {
  return createHmac("sha256", key).update("esign-download:" + artifactId + "." + expiresAtSec).digest("base64url");
}
