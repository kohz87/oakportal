import { ValidationError } from "@/lib/errors";
import { formatBytes } from "./format-bytes";

// StoredFile.sizeBytes is a 32-bit number, so one backup file (compressed) can be at most this big.
export const BACKUP_FILE_MAX_BYTES = 2 ** 31 - 1;

// Stops a backup as soon as its file passes the largest size that can be kept, with a sentence a person can act on.
export function assertBackupFits(sizeBytes: number, maxBytes: number = BACKUP_FILE_MAX_BYTES): void {
  if (sizeBytes <= maxBytes) return;
  throw new ValidationError(
    "This workspace is too large for one backup file: it passed " + formatBytes(maxBytes) + ". Back up the database and the storage folder on the server instead (see INSTALL.md, If the server is lost).",
  );
}
