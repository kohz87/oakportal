import type { Ctx } from "@/lib/ctx/types";
import { runAsRestoreWriter } from "@/lib/db/run-as-restore-writer";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { clearRestoreMarker } from "@/lib/backup/restore/clear-restore-marker";
import { executeRestore } from "@/lib/backup/restore/execute-restore";
import type { RestoreReport } from "@/lib/backup/restore/restore-types";
import { setRestoreMarker } from "@/lib/backup/restore/set-restore-marker";
import { logger } from "@/lib/log/logger";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { acquireInstallImportLock } from "@/server/migration-import/lock/acquire-install-import-lock";
import { createWorkspaceBackup } from "./create-workspace-backup";
import { findWorkspaceBackup } from "./find-workspace-backup";
import { openBackupForRestore } from "./lock/open-backup-for-restore";
import { readArchiveOrRefuse } from "./read-archive-or-refuse";
import { readManifestOrRefuse } from "./read-manifest-or-refuse";
import { readSchemaMigration } from "./read-schema-migration";
import { restoreWorkspaceSchema } from "./restore-schemas";

const SAFETY_NAME_MAX = 120;

// Restores a workspace backup over the live data of the caller's workspace (only that workspace; other workspaces and
// everyone's passwords are not touched). In order: a signed-in person with backup:update; the backup opens (the password for a
// locked one); its manifest names this workspace, fits the size limit (RESTORE_MAX_BYTES) and is from the same schema migration
// as now; the install-wide import lock is free; the workspace is marked as restoring (the scoped client refuses writes to it
// until the end, in a finally); a safety backup of the current state is taken, and if that fails nothing is changed; only then is
// the archive opened in full (so the safety backup and the archive are never in memory together); then one transaction replaces
// the rows and the files are swapped. Roles, memberships, the audit history, agent tokens, the Score connection and tool switches
// stay; links, access codes and connector keys keep their live state (see credentials/).
export async function restoreWorkspaceBackup(ctx: Ctx, input: unknown): Promise<RestoreReport> {
  const data = parseOrThrow(restoreWorkspaceSchema, input);
  if (ctx.actor !== "person" || ctx.channel !== "portal") throw new PermissionError("Only a signed-in person can restore a backup.");
  await requirePermission(ctx, "backup", "update");
  const { bytes } = await openBackupForRestore(ctx, { backupId: data.backupId, password: data.password });
  const row = await findWorkspaceBackup(ctx, data.backupId);
  const name = row.name ?? row.id;
  const manifest = readManifestOrRefuse(bytes);
  if (manifest.workspaceId !== ctx.workspaceId) throw new ValidationError("This backup belongs to another workspace.");
  const current = await readSchemaMigration(ctx);
  if (manifest.schemaMigration === null || current === null || manifest.schemaMigration !== current) {
    throw new ValidationError(
      "This backup was made on a different version of Oakportal (database " + (manifest.schemaMigration ?? "unknown") +
        "; this installation is on " + (current ?? "unknown") + "), so it cannot be restored here.",
    );
  }
  const lock = await acquireInstallImportLock();
  if (lock === null) throw new ConflictError("An import, a restore or a preview is running. Wait for it to finish, then try again.");
  try {
    await setRestoreMarker(ctx.workspaceId);
    return await runAsRestoreWriter(ctx.workspaceId, async () => {
      const safetyName = ("Before restore of " + name).slice(0, SAFETY_NAME_MAX);
      const safety = await createWorkspaceBackup(ctx, { name: safetyName, backupType: "MANUAL" });
      if (safety.status !== "COMPLETED") {
        throw new ConflictError("The safety backup of the current data could not be made, so nothing was restored. " + (safety.errorMessage ?? ""));
      }
      const archive = readArchiveOrRefuse(bytes, ctx.workspaceId);
      return executeRestore(ctx, { archive, backup: { id: row.id, name }, safety: { id: safety.id, name: safetyName } });
    });
  } finally {
    try {
      await clearRestoreMarker(ctx.workspaceId);
    } catch (err) {
      logger.error("The restoring marker could not be cleared", { workspaceId: ctx.workspaceId, reason: err instanceof Error ? err.message : "unknown" });
    }
    await lock.release();
  }
}
