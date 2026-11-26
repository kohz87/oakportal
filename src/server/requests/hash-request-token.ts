import { createHash } from "node:crypto";

// Only a hash of a request link token is stored as a lookup key. The token itself is kept encrypted.
export function hashRequestToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
