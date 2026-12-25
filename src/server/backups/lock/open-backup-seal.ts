import { createLockSeal, type LockSeal } from "@/lib/backup/lock/create-lock-seal";
import { BackupLockError } from "@/lib/backup/lock/lock-errors";
import { readBackupLock } from "@/lib/backup/lock/read-backup-lock";
import { unwrapKeyEncryptionKey } from "@/lib/backup/lock/unwrap-key-encryption-key";

// What a new backup is locked with when a password is set, or null when none is. Needs no person present: the scheduled job uses it.
export async function openBackupSeal(): Promise<LockSeal | null> {
  const record = await readBackupLock();
  if (!record) return null;
  if (!record.wrappedKey) {
    throw new BackupLockError("The backup password is set but its key is missing. Set the password again.");
  }
  if (!record.kdf) {
    throw new BackupLockError("The backup password has no key settings stored. Set the backup password again.");
  }
  return createLockSeal(unwrapKeyEncryptionKey(record.wrappedKey), record.lockSalt, record.kdf);
}
