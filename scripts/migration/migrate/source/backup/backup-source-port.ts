import type { OakcloudBackupHandle } from "@/server/migration-import/oakcloud-backup/backup-handle";
import { decodeOakcloudSecret } from "@/server/migration-import/oakcloud-backup/decode-oakcloud-secret";
import type { SourcePort } from "../source-port";
import { readBackupTable } from "./read-backup-table";

// The migrator's source over an extracted .oakbackup. Read only; close() removes the staging folder.
export function createBackupSourcePort(handle: OakcloudBackupHandle): SourcePort {
  return {
    kind: "backup",
    readTable: (read) => readBackupTable(handle, read),
    openSecret(stored: string): string {
      const decoded = decodeOakcloudSecret(stored);
      if (decoded.locked) throw new Error("A connector secret is locked in this backup and cannot be migrated");
      return decoded.value;
    },
    close: () => handle.dispose(),
  };
}
