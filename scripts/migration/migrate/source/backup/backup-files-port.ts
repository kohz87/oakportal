import type { OakcloudBackupHandle } from "@/server/migration-import/oakcloud-backup/backup-handle";
import type { SourceFilesPort } from "../source-port";

// Stored files from the backup's files/<key> entries. A key the manifest does not list is missing, never read from disk.
export function createBackupFilesPort(handle: OakcloudBackupHandle): SourceFilesPort {
  return {
    async readFile(key: string, maxBytes: number): Promise<Uint8Array | null> {
      const listed = handle.manifest.files.find((file) => file.key === key);
      if (listed === undefined || listed.size > maxBytes) return null;
      return handle.readFileBytes(key);
    },
  };
}
