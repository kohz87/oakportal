import { scryptSync } from "node:crypto";
import { BackupImportError } from "./backup-import-error";
import { KEY_BYTES, SCRYPT_OPTIONS } from "./constants";

export function deriveBackupKey(password: string, salt: Buffer): Buffer {
  if (password === "") throw new BackupImportError("A backup password is required");
  return scryptSync(password, salt, KEY_BYTES, SCRYPT_OPTIONS);
}
