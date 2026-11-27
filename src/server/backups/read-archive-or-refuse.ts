import { readRestoreArchive } from "@/lib/backup/restore/read-restore-archive";
import type { RestoreArchive } from "@/lib/backup/restore/restore-types";
import { ValidationError } from "@/lib/errors";

// Reads a backup's contents; a backup that is damaged, from another workspace or fails a check is refused with its reason.
export function readArchiveOrRefuse(bytes: Uint8Array, workspaceId: string): RestoreArchive {
  try {
    return readRestoreArchive(bytes, workspaceId);
  } catch (err) {
    throw new ValidationError(err instanceof Error ? err.message : "This backup could not be read.");
  }
}
