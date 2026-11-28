import { prepareRowUpgrade } from "@/lib/backup/restore/prepare-row-upgrade";
import type { RowUpgrade } from "@/lib/backup/restore/restore-types";
import { readArchiveOrRefuse } from "./read-archive-or-refuse";

// The refusals that can be known from the file alone (a damaged file, a kind of record this version does not know, and for an older
// backup a required column with no value), checked BEFORE the safety backup so a refusal changes nothing. The archive is read here and
// dropped on return (it is read again after the safety backup); only the upgrade notices are kept.
export async function checkBackupRestorable(bytes: Uint8Array, workspaceId: string, older: boolean): Promise<RowUpgrade | null> {
  const archive = readArchiveOrRefuse(bytes, workspaceId);
  return older ? prepareRowUpgrade(archive) : null;
}
