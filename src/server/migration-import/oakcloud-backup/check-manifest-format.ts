import { BackupImportError } from "./backup-import-error";
import { BACKUP_FORMAT, BACKUP_FORMAT_VERSION } from "./constants";

// Refuses a manifest that is not a full backup, or whose format version is not 1, before the schema is applied.
export function checkManifestFormat(raw: unknown): void {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new BackupImportError("The backup manifest is not valid");
  }
  const { format, formatVersion } = raw as Record<string, unknown>;
  if (format !== BACKUP_FORMAT) throw new BackupImportError("This is not an Oakcloud full backup");
  if (formatVersion === BACKUP_FORMAT_VERSION) return;
  if (typeof formatVersion === "number" && formatVersion > BACKUP_FORMAT_VERSION) {
    throw new BackupImportError("This backup was made by a newer version of Oakcloud. Update this install first.");
  }
  throw new BackupImportError("This backup format version is not supported");
}
