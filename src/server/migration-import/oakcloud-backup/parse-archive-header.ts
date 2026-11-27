import { BackupImportError } from "./backup-import-error";
import { BACKUP_FORMAT_VERSION, BACKUP_MAGIC, HEADER_BYTES, IV_BYTES, SALT_BYTES } from "./constants";

export interface ArchiveHeader {
  salt: Buffer;
  iv: Buffer;
}

const NOT_A_BACKUP = "This is not an Oakcloud backup file";

// Checks the fixed-size header: exact length, magic and format version. Anything else is refused.
export function parseArchiveHeader(header: Buffer): ArchiveHeader {
  if (header.length !== HEADER_BYTES) throw new BackupImportError(NOT_A_BACKUP);
  if (!header.subarray(0, BACKUP_MAGIC.length).equals(BACKUP_MAGIC)) throw new BackupImportError(NOT_A_BACKUP);
  const version = header[BACKUP_MAGIC.length];
  if (version > BACKUP_FORMAT_VERSION) {
    throw new BackupImportError("This backup was made by a newer version of Oakcloud. Update this install first.");
  }
  if (version !== BACKUP_FORMAT_VERSION) throw new BackupImportError("This backup format version is not supported");
  const saltStart = BACKUP_MAGIC.length + 1;
  const ivStart = saltStart + SALT_BYTES;
  return {
    salt: Buffer.from(header.subarray(saltStart, ivStart)),
    iv: Buffer.from(header.subarray(ivStart, ivStart + IV_BYTES)),
  };
}
