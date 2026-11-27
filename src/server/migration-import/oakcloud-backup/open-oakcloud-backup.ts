import { tmpdir } from "node:os";
import type { OakcloudBackupHandle } from "./backup-handle";
import { checkManifestEntries } from "./check-manifest-entries";
import { extractArchive } from "./extract-archive";
import { readBackupFileBytes } from "./read-backup-file-bytes";
import { readBackupManifest } from "./read-backup-manifest";
import { readImportMaxBytes } from "./read-import-limit";
import { readTableRows } from "./read-table-rows";
import { removeStagingDir } from "./remove-staging-dir";

export interface OpenBackupOptions {
  /** Folder that holds the staging folder. Defaults to the system temp folder. */
  stagingRoot?: string;
  /** Cap on the decompressed size. Defaults to OAKCLOUD_IMPORT_MAX_BYTES, then 50 GB. */
  maxBytes?: number;
}

// Decrypts and verifies the whole archive, then returns a read-only handle. On any failure the staging folder is removed.
export async function openOakcloudBackup(
  filePath: string,
  password: string,
  options: OpenBackupOptions = {},
): Promise<OakcloudBackupHandle> {
  const maxBytes = options.maxBytes ?? readImportMaxBytes(process.env);
  const { stagingDir, names } = await extractArchive(filePath, password, options.stagingRoot ?? tmpdir(), maxBytes);
  let manifest;
  try {
    manifest = await readBackupManifest(stagingDir);
    checkManifestEntries(names, manifest);
  } catch (error) {
    await removeStagingDir(stagingDir);
    throw error;
  }
  return {
    manifest,
    readTableRows: (table, preserveNumbers) => readTableRows(stagingDir, manifest, table, preserveNumbers),
    readFileBytes: (key) => readBackupFileBytes(stagingDir, manifest, key),
    dispose: () => removeStagingDir(stagingDir),
  };
}
