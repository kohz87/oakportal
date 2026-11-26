import { randomBytes } from "node:crypto";
import { deriveKeyEncryptionKey } from "./derive-key-encryption-key";
import { hashBackupPassword } from "./hash-backup-password";
import { SALT_BYTES } from "./lock-constants";

export type LockMaterial = { verifier: string; lockSalt: Buffer; kek: Buffer };

// Everything a new password needs: its verifier, a fresh scrypt salt and the key-encryption key it derives.
export async function createLockMaterial(password: string): Promise<LockMaterial> {
  const lockSalt = randomBytes(SALT_BYTES);
  const [verifier, kek] = await Promise.all([hashBackupPassword(password), deriveKeyEncryptionKey(password, lockSalt)]);
  return { verifier, lockSalt, kek };
}
