import { backupFileName } from "@/lib/backup/backup-file-name";
import { buildStorageKey } from "@/lib/storage/build-storage-key";

// The name a backup file is downloaded under, and where it is kept. Both follow from the backup's own row, so the file of a backup
// that was cut off can be found again (failInterruptedBackups).
export function backupStorageKey(backup: { id: string; workspaceId: string; createdAt: Date }, locked: boolean): { name: string; key: string } {
  const plain = backupFileName(backup.createdAt);
  const name = locked ? plain.replace(/\.tar\.gz$/, ".oakbackup") : plain;
  return { name, key: buildStorageKey(backup.workspaceId, backup.createdAt, backup.id, name) };
}
