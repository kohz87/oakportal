import { timingSafeEqual } from "node:crypto";
import { hashAccessCode } from "./hash-access-code";

export function accessCodeMatches(code: string, recipientId: string, storedHash: string | null): boolean {
  if (!storedHash) return false;
  const a = Buffer.from(hashAccessCode(code, recipientId), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
