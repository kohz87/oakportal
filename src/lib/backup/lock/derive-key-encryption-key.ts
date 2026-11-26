import { scrypt } from "node:crypto";
import { KEY_BYTES, SCRYPT_DEFAULT, SCRYPT_MAX_MEMORY } from "./lock-constants";
import type { LockKdf } from "./lock-header-schema";

// scrypt(password, lockSalt) -> the 32-byte key-encryption key. Slow on purpose.
export function deriveKeyEncryptionKey(password: string, lockSalt: Buffer, kdf: LockKdf = SCRYPT_DEFAULT): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const options = { N: 2 ** kdf.logN, r: kdf.r, p: kdf.p, maxmem: SCRYPT_MAX_MEMORY };
    scrypt(password, lockSalt, KEY_BYTES, options, (err, key) => (err ? reject(err) : resolve(key)));
  });
}
