import { createCipheriv, randomBytes } from "node:crypto";
import { buildLockHeader } from "@/lib/backup/lock/build-lock-header";
import { deriveFileKey } from "@/lib/backup/lock/derive-file-key";
import { NONCE_BYTES, SALT_BYTES } from "@/lib/backup/lock/lock-constants";
import type { LockKdf } from "@/lib/backup/lock/lock-header-schema";

// Encrypts a backup (gzip bytes) into a locked file: header | GCM tag | ciphertext. The header is the AAD.
export function sealLockedBackup(plain: Uint8Array, kek: Buffer, lockSalt: Buffer, kdf: LockKdf): Uint8Array {
  const fileSalt = randomBytes(SALT_BYTES);
  const nonce = randomBytes(NONCE_BYTES);
  const header = buildLockHeader({ lockSalt, fileSalt, nonce, kdf });
  const cipher = createCipheriv("aes-256-gcm", deriveFileKey(kek, fileSalt), nonce);
  cipher.setAAD(header);
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  return new Uint8Array(Buffer.concat([header, cipher.getAuthTag(), body]));
}
