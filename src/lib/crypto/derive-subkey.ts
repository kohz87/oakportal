import { hkdfSync } from "node:crypto";
import { getEncryptionKey } from "./encryption-key";

// A 32-byte key for one purpose, derived from ENCRYPTION_KEY with HKDF-SHA256 and a label, so the data-encryption key
// itself is never reused as an HMAC key. Different labels give unrelated keys.
export function deriveSubkey(label: string): Buffer {
  return Buffer.from(hkdfSync("sha256", getEncryptionKey(), Buffer.alloc(0), "oakportal:" + label, 32));
}
