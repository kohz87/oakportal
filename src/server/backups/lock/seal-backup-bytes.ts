import { BackupLockError } from "@/lib/backup/lock/lock-errors";
import { readBackupLock } from "@/lib/backup/lock/read-backup-lock";
import { sealLockedBackup } from "@/lib/backup/lock/seal-locked-backup";
import { unwrapKeyEncryptionKey } from "@/lib/backup/lock/unwrap-key-encryption-key";

export type SealedBackup = { bytes: Uint8Array; locked: boolean };

// Seals a finished backup (gzip bytes) when a password is set. Needs no person present: the scheduled job uses it.
// With no password set the bytes are returned unchanged.
export async function sealBackupBytes(gzipped: Uint8Array): Promise<SealedBackup> {
  const record = await readBackupLock();
  if (!record) return { bytes: gzipped, locked: false };
  if (!record.wrappedKey) {
    throw new BackupLockError("The backup password is set but its key is missing. Set the password again.");
  }
  if (!record.kdf) {
    throw new BackupLockError("The backup password has no key settings stored. Set the backup password again.");
  }
  const kek = unwrapKeyEncryptionKey(record.wrappedKey);
  return { bytes: sealLockedBackup(gzipped, kek, record.lockSalt, record.kdf), locked: true };
}
