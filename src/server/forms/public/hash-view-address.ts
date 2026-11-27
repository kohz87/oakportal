import { createHmac } from "node:crypto";
import { deriveSubkey } from "@/lib/crypto/derive-subkey";
import { ipBucket } from "@/lib/http/ip-bucket";

// A daily salted hash of a visitor address, for the view rate limit only. The address itself is never stored: the key
// is an HMAC (with a subkey derived from the encryption key for this one purpose) of the day, the form and the visitor
// bucket (an IPv6 visitor is one /64), so it cannot be turned back into the address and it changes every day.
export function hashViewAddress(ip: string, publicId: string, now: Date = new Date()): string {
  const day = now.toISOString().slice(0, 10);
  return createHmac("sha256", deriveSubkey("form-view-rate")).update(day + ":" + publicId + ":" + ipBucket(ip)).digest("hex").slice(0, 32);
}
