import { BackupImportError } from "./backup-import-error";
import { FILE_ENTRY_PREFIX, MANIFEST_ENTRY, TABLE_ENTRY_PREFIX, TABLE_ENTRY_SUFFIX } from "./constants";
import type { FullBackupManifest } from "./manifest-schema";

// Every table and stored file the manifest lists must have been extracted. Extra entries are never read.
export function checkManifestEntries(names: string[], manifest: FullBackupManifest): void {
  const present = new Set(names);
  if (!present.has(MANIFEST_ENTRY)) throw new BackupImportError("The backup file has no manifest");
  for (const table of manifest.tables) {
    if (!present.has(TABLE_ENTRY_PREFIX + table.name + TABLE_ENTRY_SUFFIX)) {
      throw new BackupImportError("The backup is missing a table file");
    }
  }
  for (const file of manifest.files) {
    if (!present.has(FILE_ENTRY_PREFIX + file.key)) throw new BackupImportError("The backup is missing a stored file");
  }
}
