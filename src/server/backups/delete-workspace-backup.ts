import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { writeAudit } from "@/lib/audit/write-audit";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertBackupWriter } from "./assert-backup-writer";
import { backupIdSchema } from "./schemas";
import { findWorkspaceBackup } from "./find-workspace-backup";
import { removeBackupBytes } from "./remove-backup-bytes";

// Deletes a backup: its row is marked DELETED, its stored file row is removed in the same transaction, and the
// bytes are removed after the commit. Full restores later read only live backups.
export async function deleteWorkspaceBackup(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(backupIdSchema, input);
  assertBackupWriter(ctx);
  await requirePermission(ctx, "backup", "delete");
  const row = await findWorkspaceBackup(ctx, data.backupId);
  const scoped = getScopedDb(ctx);
  const file = row.storedFileId
    ? await scoped.storedFile.findFirst({ where: { id: row.storedFileId }, select: { id: true, storageKey: true } })
    : null;
  await scoped.$transaction(async (tx) => {
    await tx.workspaceBackup.update({
      where: { id: row.id },
      data: { status: "DELETED", deletedAt: new Date(), storedFileId: null },
    });
    if (file) await tx.storedFile.deleteMany({ where: { id: file.id } });
    await writeAudit(tx, ctx, {
      action: "BACKUP_DELETED",
      resource: "backup",
      resourceId: row.id,
      summary: "Deleted backup " + (row.name ?? row.id),
    });
  });
  if (file) await removeBackupBytes(file.storageKey);
  return { id: row.id };
}
