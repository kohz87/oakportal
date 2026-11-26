import { randomBytes } from "node:crypto";

// The public id in the link /f/<publicId>: 9 random bytes, URL-safe, 12 characters. Globally unique in the database.
export function generatePublicId(): string {
  return randomBytes(9).toString("base64url");
}
