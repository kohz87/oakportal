import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { BACKUP_SELECT } from "./backup-select";

// Backups of the caller's workspace, newest first. Deleted backups are left out. Each row carries its stored file's
// mime type (read in a second query, since relations are not allowed on scoped reads) so the screen can tell a locked
// backup from a plain one.
export async function listWorkspaceBackups(ctx: Ctx) {
  await requirePermission(ctx, "backup", "read");
  const scoped = getScopedDb(ctx);
  const rows = await scoped.workspaceBackup.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
    select: BACKUP_SELECT,
  });
  const fileIds = rows.map((row) => row.storedFileId).filter((id): id is string => id !== null);
  const files = fileIds.length
    ? await scoped.storedFile.findMany({ where: { id: { in: fileIds } }, select: { id: true, mimeType: true } })
    : [];
  const mimeTypes = new Map(files.map((file) => [file.id, file.mimeType]));
  return rows.map((row) => {
    const mimeType = row.storedFileId ? mimeTypes.get(row.storedFileId) : undefined;
    return { ...row, storedFile: mimeType ? { mimeType } : null };
  });
}
