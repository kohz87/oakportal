import { createHash } from "node:crypto";

// Only a SHA-256 hash of a form token is used for lookups. The token itself is kept encrypted for copying.
export function hashFormToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
