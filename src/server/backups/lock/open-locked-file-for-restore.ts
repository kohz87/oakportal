import { openLockedBackup } from "@/lib/backup/lock/open-locked-backup";
import { openLockedBackupWithPassword } from "@/lib/backup/lock/open-locked-backup-with-password";
import { readBackupLock } from "@/lib/backup/lock/read-backup-lock";
import { unwrapKeyEncryptionKey } from "@/lib/backup/lock/unwrap-key-encryption-key";
import { assertFilePassword } from "./assert-file-password";

// The plain bytes of a locked file once the typed password is accepted. A file under the current lock is opened with the
// stored key (the verifier already said yes, so no scrypt run); an older file was already opened by the check.
export async function openLockedFileForRestore(bytes: Uint8Array, password: string): Promise<Uint8Array> {
  const opened = await assertFilePassword(bytes, password);
  if (opened) return opened;
  const record = await readBackupLock();
  if (record?.wrappedKey) return openLockedBackup(bytes, unwrapKeyEncryptionKey(record.wrappedKey));
  return openLockedBackupWithPassword(bytes, password);
}
