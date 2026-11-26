import { createCipheriv, randomBytes } from "node:crypto";
import { buildLockHeader } from "./build-lock-header";
import { deriveFileKey } from "./derive-file-key";
import { NONCE_BYTES, SALT_BYTES, SCRYPT_DEFAULT } from "./lock-constants";
import type { LockKdf } from "./lock-header-schema";

// Encrypts a backup (gzip bytes) into a locked file: header | GCM tag | ciphertext. The header is the AAD.
export function sealLockedBackup(plain: Uint8Array, kek: Buffer, lockSalt: Buffer, kdf: LockKdf = SCRYPT_DEFAULT): Uint8Array {
  const fileSalt = randomBytes(SALT_BYTES);
  const nonce = randomBytes(NONCE_BYTES);
  const header = buildLockHeader({ lockSalt, fileSalt, nonce, kdf });
  const cipher = createCipheriv("aes-256-gcm", deriveFileKey(kek, fileSalt), nonce);
  cipher.setAAD(header);
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  return new Uint8Array(Buffer.concat([header, cipher.getAuthTag(), body]));
}
