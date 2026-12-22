import { createHmac } from "node:crypto";
import { deriveSubkey } from "@/lib/crypto/derive-subkey";
import { ipBucket } from "@/lib/http/ip-bucket";

// The key for one address within one scope (a minute, or one form for an hour). The address is never stored: the key is a keyed hash
// of its bucket (an IPv6 visitor is one /64), so the table holds no address.
export function nameCheckRateKey(ip: string, scope: string): string {
  return "name-check:" + createHmac("sha256", deriveSubkey("name-check-rate")).update(ipBucket(ip) + ":" + scope).digest("hex").slice(0, 32);
}
