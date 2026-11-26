import { randomBytes } from "node:crypto";

// A link token: 32 random bytes, URL-safe, 43 characters.
export function generateRequestToken(): string {
  return randomBytes(32).toString("base64url");
}
