import { BackupImportError } from "./backup-import-error";

// Disk problems while writing the staging folder are reported as such. Anything else from decrypt or gunzip means the
// password is wrong or the file was changed, and the cause is not revealed.
const DISK_CODES = new Set(["ENOSPC", "EIO", "EACCES", "EPERM", "EROFS", "EMFILE", "ENFILE"]);

export function toBackupError(error: unknown): BackupImportError {
  if (error instanceof BackupImportError) return error;
  const code = (error as { code?: unknown } | null)?.code;
  if (typeof code === "string" && DISK_CODES.has(code)) {
    return new BackupImportError("The import could not write its staging files (" + code + "). Free disk space or check the staging folder.");
  }
  return new BackupImportError("Wrong backup password, or the backup file is damaged");
}
