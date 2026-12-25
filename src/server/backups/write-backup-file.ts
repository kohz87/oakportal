import { BACKUP_MIME_TYPE } from "@/lib/backup/backup-format";
import { LOCKED_BACKUP_MIME_TYPE } from "@/lib/backup/lock/lock-constants";
import { openArchiveWriter } from "@/lib/backup/open-archive-writer";
import type { Ctx } from "@/lib/ctx/types";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { hashChunks } from "@/lib/storage/hash-chunks";
import { partKey } from "@/lib/storage/part-key";
import { readHandle } from "@/lib/storage/read-handle";
import { backupStorageKey } from "./backup-storage-key";
import { openBackupSeal } from "./lock/open-backup-seal";
import { readSchemaMigration } from "./read-schema-migration";
import { writeWorkspaceArchive, type WrittenArchive } from "./write-workspace-archive";

export interface BackupFile extends WrittenArchive {
  storageKey: string;
  name: string;
  mimeType: string;
  sha256: string;
  sizeBytes: number;
}

// Writes the file of one backup into storage by its own path: the upload limit (store-file-schema.ts) does not apply to it, and it is
// never in memory as a whole. Locked with the backup password when one is set. It appears under its key only when it is complete; a
// failure takes the unfinished file away.
export async function writeBackupFile(ctx: Ctx, backup: { id: string; createdAt: Date }): Promise<BackupFile> {
  const seal = await openBackupSeal();
  const { name, key } = backupStorageKey({ ...backup, workspaceId: ctx.workspaceId }, seal !== null);
  const provider = getStorageProvider();
  const file = await provider.startFile(key);
  const archive = openArchiveWriter(file.path, { seal, createdAt: backup.createdAt });
  try {
    const written = await writeWorkspaceArchive(ctx, archive, { createdAt: backup.createdAt, schemaMigration: await readSchemaMigration(ctx) });
    await archive.finish();
    const handle = await provider.openRead(partKey(key));
    const checksum = await hashChunks(readHandle(handle)).finally(() => handle.close());
    // Last, because discard cannot take a file away that is already under its key.
    if (!(await file.commit())) throw new Error("A file is already kept under this backup's key.");
    return { ...written, ...checksum, storageKey: key, name, mimeType: seal ? LOCKED_BACKUP_MIME_TYPE : BACKUP_MIME_TYPE };
  } catch (err) {
    await archive.abort();
    await file.discard();
    throw err;
  }
}
