import { assertSafeKey } from "@/lib/storage/assert-safe-key";
import { openCheckedFile } from "@/lib/storage/open-checked-file";
import { unusableFileReason } from "@/server/backups/unusable-file-reason";
import type { PackedFile, RestoreArchive } from "./restore-types";

export interface PlannedFile extends PackedFile {
  key: string;
  name: string;
  // Something else is at the key: a file that was damaged or changed since.
  replaces: boolean;
}

export interface RestoreFilePlan {
  // By archive entry name.
  files: Map<string, PlannedFile>;
  // How many of them are Word template files.
  templateFiles: number;
}

// Which of the backup's files are not on disk with the same bytes, and where each goes: a stored file at the key its StoredFile row
// names (a file the backup lists as left out is skipped), a Word template file at its own key. A file whose checksum is right is left
// alone; one that differs is replaced, because the records that come back name the backup's bytes. Every stored file's key must sit
// inside this workspace's folder. Nothing is written here.
export async function planRestoreFiles(workspaceId: string, archive: RestoreArchive): Promise<RestoreFilePlan> {
  const files: RestoreFilePlan["files"] = new Map();
  const plan = async (key: string, name: string, file: PackedFile) => {
    const onDisk = await openCheckedFile(key, file.sha256).catch((err: unknown) => unusableFileReason(err));
    if (typeof onDisk === "string") files.set(file.entry, { ...file, key, name, replaces: onDisk === "damaged" });
    else await onDisk.handle.close();
  };
  for (const row of archive.rows.StoredFile ?? []) {
    const id = String(row.id);
    const key = row.storageKey;
    const file = archive.files.get(id);
    if (typeof key !== "string" || !key.startsWith(workspaceId + "/") || (!file && !archive.missingFileIds.has(id))) {
      throw new Error("A stored file in this backup cannot be placed, so it is not restored.");
    }
    assertSafeKey(key);
    if (file) await plan(key, String(row.name ?? ""), file);
  }
  const stored = files.size;
  for (const [key, file] of archive.templateFiles) await plan(key, "", file);
  return { files, templateFiles: files.size - stored };
}
