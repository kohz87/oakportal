import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import type { RestoreReport } from "@/lib/backup/restore/restore-types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { openBackupForRestore } from "./lock/open-backup-for-restore";
import { restoreOpenBackup } from "./restore-open-backup";
import { restoreWorkspaceSchema } from "./restore-schemas";

// Restores a workspace backup over the live data of the caller's workspace (only that workspace; other workspaces and
// everyone's passwords are not touched). In order: a signed-in person with backup:update; the backup opens (the password for a
// locked one) and is read through once: its rows into memory (RESTORE_MAX_BYTES at most), its files only through their checksums; it
// names this workspace and is from the same schema migration as now, or an earlier one this database has applied with only
// safe-to-cross migrations since (its rows are then upgraded to the current columns; a later, unknown or unsafe-gap one is refused);
// it holds no unknown record types and no older backup lacks a required column. All those refusals change nothing. Then: the
// install-wide import lock is free; the workspace is marked as restoring (the scoped client refuses writes to it until the end, in a
// finally); a safety backup of the current state is taken, and if that fails nothing is changed; the files that are not on disk are
// written from the backup; one transaction replaces the rows; files no longer used go. Roles, memberships, the audit history, agent
// tokens, the Score connection and tool switches stay; links, access codes and connector keys keep their live state (see credentials/).
export async function restoreWorkspaceBackup(ctx: Ctx, input: unknown): Promise<RestoreReport> {
  const data = parseOrThrow(restoreWorkspaceSchema, input);
  if (ctx.actor !== "person" || ctx.channel !== "portal") throw new PermissionError("Only a signed-in person can restore a backup.");
  await requirePermission(ctx, "backup", "update");
  const backup = await openBackupForRestore(ctx, { backupId: data.backupId, password: data.password });
  try {
    return await restoreOpenBackup(ctx, data.backupId, backup);
  } finally {
    await backup.close();
  }
}
