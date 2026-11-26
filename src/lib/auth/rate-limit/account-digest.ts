import { createHash } from "node:crypto";

// The email is hashed so the AuthAttempt table never stores plain addresses.
export function accountDigest(email: string): string {
  return createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}
