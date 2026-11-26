import { createHash } from "node:crypto";

// Reset tokens are stored only as SHA-256 hashes.
export function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
