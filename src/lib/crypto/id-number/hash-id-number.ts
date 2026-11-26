import { createHmac, hkdfSync } from "node:crypto";
import { getEncryptionKey } from "../encryption-key";
import { normalizeIdNumber } from "./normalize-id-number";

// Keyed hash (HMAC-SHA256, hex) of the normalized ID number, used to find duplicates without decrypting.
// The HMAC key is derived from ENCRYPTION_KEY with HKDF-SHA256 and a fixed info label, so the hash
// cannot be recomputed from the plain number without the server key. Changing ENCRYPTION_KEY changes every hash.
const HASH_KEY_INFO = "oakportal:id-number-hash:v1";

export function hashIdNumber(value: string): string {
  const key = Buffer.from(hkdfSync("sha256", getEncryptionKey(), Buffer.alloc(0), HASH_KEY_INFO, 32));
  return createHmac("sha256", key).update(normalizeIdNumber(value), "utf8").digest("hex");
}
