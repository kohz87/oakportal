import type { ArchiveWriter } from "@/lib/backup/archive-writer";
import { fileEntryName } from "@/lib/backup/file-entry-name";
import type { BackupManifest } from "@/lib/backup/manifest-schema";
import { logger } from "@/lib/log/logger";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { openCheckedFile } from "@/lib/storage/open-checked-file";
import { readHandle } from "@/lib/storage/read-handle";
import { unusableFileReason } from "./unusable-file-reason";
import type { BackupStoredFile } from "./write-model-rows";

// Adds the bytes of every stored file, one at a time. A file that is missing on disk, or whose bytes are not the ones that were stored,
// is left out and listed. A disk or rights error stops the backup: it could otherwise look good and be nearly empty.
export async function writeStoredFiles(archive: ArchiveWriter, rows: readonly BackupStoredFile[]): Promise<Pick<BackupManifest, "files" | "missingFiles">> {
  const files: BackupManifest["files"] = [];
  const missingFiles: BackupManifest["missingFiles"] = [];
  const provider = getStorageProvider().id;
  for (const row of rows) {
    if (row.provider !== provider) throw new Error("This file is kept with the " + row.provider + " provider, which is not available yet.");
    const checked = await openCheckedFile(row.storageKey, row.sha256).catch((err: unknown) => unusableFileReason(err));
    if (typeof checked === "string") {
      logger.warn("A stored file is missing or damaged on disk and is left out of the backup", { storedFileId: row.id, key: row.storageKey, reason: checked });
      missingFiles.push({ storedFileId: row.id, key: row.storageKey, name: row.name, reason: checked });
      continue;
    }
    const entry = fileEntryName(row.id);
    try {
      await archive.add(entry, checked.sizeBytes, readHandle(checked.handle));
    } finally {
      await checked.handle.close();
    }
    files.push({ id: row.id, name: row.name, mimeType: row.mimeType, sizeBytes: checked.sizeBytes, sha256: row.sha256, entry });
  }
  return { files, missingFiles };
}
