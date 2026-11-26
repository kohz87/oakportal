import { createHash } from "node:crypto";

// Salted with the recipient id, so the six digits cannot be looked up from a hash table.
export function hashAccessCode(code: string, recipientId: string): string {
  return createHash("sha256").update(recipientId + ":" + code).digest("hex");
}
