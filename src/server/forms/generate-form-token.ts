import { randomBytes } from "node:crypto";

// A personal or resume token for a form link: 32 random bytes, URL-safe.
export function generateFormToken(): string {
  return randomBytes(32).toString("base64url");
}
