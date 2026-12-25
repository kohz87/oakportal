import type { FileHandle } from "node:fs/promises";
import { deriveKeyEncryptionKey } from "@/lib/backup/lock/derive-key-encryption-key";
import type { LockHeader } from "@/lib/backup/lock/lock-header-schema";
import { openLockedStream } from "@/lib/backup/lock/open-locked-stream";
import { parseLockHeader } from "@/lib/backup/lock/parse-lock-header";
import { readBackupLock } from "@/lib/backup/lock/read-backup-lock";
import { readLockStart } from "@/lib/backup/lock/read-lock-start";
import { verifyBackupPassword } from "@/lib/backup/lock/verify-backup-password";
import { ValidationError } from "@/lib/errors";

export const PASSWORD_REFUSED = "That password does not open this backup.";

// Checks the typed password for one locked file, reading only its header first, and returns the key that opens it. A file made under
// the current lock is checked against the verifier and that answer is final (nothing is derived or decrypted on a miss). Any other
// file (made before a change or removal) is checked by reading it through once, because the GCM tag only passes for its own password.
export async function openFileKey(handle: FileHandle, password: string): Promise<Buffer> {
  let header: LockHeader;
  try {
    header = parseLockHeader(await readLockStart(handle));
  } catch {
    throw new ValidationError("This backup file is damaged.");
  }
  const record = await readBackupLock();
  const isCurrent = record !== null && record.lockSalt.equals(header.lockSalt);
  if (isCurrent && !(await verifyBackupPassword(password, record.verifier))) throw new ValidationError(PASSWORD_REFUSED);
  const kek = await deriveKeyEncryptionKey(password, header.lockSalt, header.kdf);
  if (isCurrent) return kek;
  try {
    for await (const piece of openLockedStream(handle, kek)) void piece;
  } catch {
    throw new ValidationError(PASSWORD_REFUSED);
  }
  return kek;
}
