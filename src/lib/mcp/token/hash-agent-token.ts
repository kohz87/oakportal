import { createHash } from "node:crypto";

// The stored form of a token: SHA-256 hex. The token itself is never stored.
export function hashAgentToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}
