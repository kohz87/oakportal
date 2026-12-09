import { createHash } from "node:crypto";

// The S256 code challenge of a PKCE verifier: base64url of its SHA-256.
export function pkceChallengeOf(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}
