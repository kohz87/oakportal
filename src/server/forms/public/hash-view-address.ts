import { createHmac } from "node:crypto";
import { getEncryptionKey } from "@/lib/crypto/encryption-key";

// A daily salted hash of a visitor address, for the view rate limit only. The address itself is never stored: the key
// is an HMAC of the day, the form and the address, so it cannot be turned back into the address and it changes every day.
export function hashViewAddress(ip: string, publicId: string, now: Date = new Date()): string {
  const day = now.toISOString().slice(0, 10);
  return createHmac("sha256", getEncryptionKey()).update(day + ":" + publicId + ":" + ip).digest("hex").slice(0, 32);
}
