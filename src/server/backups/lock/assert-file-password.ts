import { ValidationError } from "@/lib/errors";
import { readBackupLock } from "@/lib/backup/lock/read-backup-lock";
import { verifyBackupPassword } from "@/lib/backup/lock/verify-backup-password";
import { openLockedBackupWithPassword } from "@/lib/backup/lock/open-locked-backup-with-password";
import { parseLockHeader } from "@/lib/backup/lock/parse-lock-header";

export const PASSWORD_REFUSED = "That password does not open this backup.";

// Checks the typed password for one locked file, reading only its header first. A file made under the current lock is
// checked against the verifier and that answer is final (no key derivation or decryption on a miss). Any other file (made
// before a change or removal) is checked by opening it, because the GCM tag only passes for its own password; the opened
// bytes are returned then so the caller need not open it twice. Returns null when the verifier was enough.
export async function assertFilePassword(bytes: Uint8Array, password: string): Promise<Uint8Array | null> {
  let lockSalt: Buffer;
  try {
    lockSalt = parseLockHeader(bytes).lockSalt;
  } catch {
    throw new ValidationError("This backup file is damaged.");
  }
  const record = await readBackupLock();
  if (record && record.lockSalt.equals(lockSalt)) {
    if (await verifyBackupPassword(password, record.verifier)) return null;
    throw new ValidationError(PASSWORD_REFUSED);
  }
  try {
    return await openLockedBackupWithPassword(bytes, password);
  } catch {
    throw new ValidationError(PASSWORD_REFUSED);
  }
}
