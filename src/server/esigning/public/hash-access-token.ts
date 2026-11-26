import { createHash } from "node:crypto";

// Lookup key for a signing link. Only this SHA-256 is stored; the link token itself is kept encrypted for staff to copy.
export function hashAccessToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
