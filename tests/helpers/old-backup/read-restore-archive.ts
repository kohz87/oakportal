import { checkRestoreArchive } from "@/lib/backup/restore/check-restore-archive";
import { readArchiveContents } from "@/lib/backup/restore/read-archive-contents";
import type { RestoreArchive } from "@/lib/backup/restore/restore-types";
import { entriesOf } from "./entries-of";

// Reads and checks a backup file held in memory, as a restore does.
export async function readRestoreArchive(gzipped: Uint8Array, workspaceId: string): Promise<RestoreArchive> {
  return checkRestoreArchive(await readArchiveContents(entriesOf(gzipped)), workspaceId);
}
