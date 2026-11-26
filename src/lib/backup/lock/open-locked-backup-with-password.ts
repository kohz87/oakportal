import { deriveKeyEncryptionKey } from "./derive-key-encryption-key";
import { openLockedBackup } from "./open-locked-backup";
import { parseLockHeader } from "./parse-lock-header";

// Opens a locked backup with the password alone: the header gives the salt and scrypt settings. No database needed.
export async function openLockedBackupWithPassword(bytes: Uint8Array, password: string): Promise<Uint8Array> {
  const header = parseLockHeader(bytes);
  const kek = await deriveKeyEncryptionKey(password, header.lockSalt, header.kdf);
  return openLockedBackup(bytes, kek);
}
