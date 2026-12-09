import { randomBytes } from "node:crypto";

// 32 random bytes as URL-safe text: for the state, the nonce and the PKCE verifier.
export function randomUrlSafe(): string {
  return randomBytes(32).toString("base64url");
}
