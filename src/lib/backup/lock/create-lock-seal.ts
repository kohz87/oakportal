import { createCipheriv, randomBytes, type CipherGCM } from "node:crypto";
import { buildLockHeader } from "./build-lock-header";
import { deriveFileKey } from "./derive-file-key";
import { NONCE_BYTES, SALT_BYTES } from "./lock-constants";
import type { LockKdf } from "./lock-header-schema";

export interface LockSeal {
  header: Buffer;
  cipher: CipherGCM;
}

// What one locked file (header | GCM tag | ciphertext) is written with: its header, which is the additional data, and the cipher the
// gzip bytes go through. Every file gets its own salt and nonce. The tag is known only after the last byte.
export function createLockSeal(kek: Buffer, lockSalt: Buffer, kdf: LockKdf): LockSeal {
  const fileSalt = randomBytes(SALT_BYTES);
  const nonce = randomBytes(NONCE_BYTES);
  const header = buildLockHeader({ lockSalt, fileSalt, nonce, kdf });
  const cipher = createCipheriv("aes-256-gcm", deriveFileKey(kek, fileSalt), nonce);
  cipher.setAAD(header);
  return { header, cipher };
}
