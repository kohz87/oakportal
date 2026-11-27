import { randomBytes } from "node:crypto";
import { deriveKeyEncryptionKey } from "./derive-key-encryption-key";
import { hashBackupPassword } from "./hash-backup-password";
import { SALT_BYTES, SCRYPT_DEFAULT } from "./lock-constants";
import type { LockKdf } from "./lock-header-schema";

export type LockMaterial = { verifier: string; lockSalt: Buffer; kek: Buffer; kdf: LockKdf };

// Everything a new password needs: its verifier, a fresh scrypt salt, the key-encryption key it derives and the scrypt
// settings used (stored with the lock, so later backups are sealed with the settings the key was made with).
export async function createLockMaterial(password: string): Promise<LockMaterial> {
  const lockSalt = randomBytes(SALT_BYTES);
  const kdf: LockKdf = { ...SCRYPT_DEFAULT };
  const [verifier, kek] = await Promise.all([hashBackupPassword(password), deriveKeyEncryptionKey(password, lockSalt, kdf)]);
  return { verifier, lockSalt, kek, kdf };
}
