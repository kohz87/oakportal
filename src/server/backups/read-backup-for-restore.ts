import { checkRestoreArchive } from "@/lib/backup/restore/check-restore-archive";
import { prepareRowUpgrade } from "@/lib/backup/restore/prepare-row-upgrade";
import { readArchiveContents } from "@/lib/backup/restore/read-archive-contents";
import type { RestoreArchive, RowUpgrade } from "@/lib/backup/restore/restore-types";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { classifyBackupMigration } from "./classify-backup-migration";
import type { OpenBackup } from "./lock/open-backup-for-restore";
import { refuseBackupMigration } from "./refuse-backup-migration";

// Reads and checks a whole backup and works out how an older one is upgraded. Everything that can be refused from the file alone is
// refused here with its reason, and nothing is changed.
export async function readBackupForRestore(ctx: Ctx, backup: OpenBackup): Promise<{ archive: RestoreArchive; upgrade: RowUpgrade | null }> {
  const refuse = (err: unknown): never => {
    throw new ValidationError(err instanceof Error ? err.message : "This backup could not be read.");
  };
  const contents = await readArchiveContents(backup.entries()).catch(refuse);
  const { workspaceId, schemaMigration } = contents.manifest;
  if (workspaceId !== ctx.workspaceId) throw new ValidationError("This backup belongs to another workspace.");
  const { relation, current, blockedBy } = await classifyBackupMigration(ctx, schemaMigration);
  refuseBackupMigration(relation, schemaMigration, current, blockedBy);
  let archive: RestoreArchive;
  try {
    archive = checkRestoreArchive(contents, ctx.workspaceId);
  } catch (err) {
    return refuse(err);
  }
  return { archive, upgrade: relation === "older" ? await prepareRowUpgrade(archive) : null };
}
