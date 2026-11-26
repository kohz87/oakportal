import type { Ctx } from "@/lib/ctx/types";
import { writeAudit } from "@/lib/audit/write-audit";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { isLockedMimeType } from "@/lib/backup/lock/is-locked-mime-type";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { findWorkspaceBackup } from "@/server/backups/find-workspace-backup";
import { assertFilePassword } from "./assert-file-password";
import { readStoredMimeType } from "./read-stored-mime-type";
import { lockedDownloadSchema } from "./lock-schemas";

// Run before a locked backup is downloaded. The typed password must open it. Plain backups need no password.
// Writes BACKUP_LOCKED_DOWNLOAD on success; the download itself is still audited by downloadWorkspaceBackup.
export async function confirmLockedDownload(ctx: Ctx, input: unknown): Promise<{ locked: boolean }> {
  const data = parseOrThrow(lockedDownloadSchema, input);
  await requirePermission(ctx, "backup", "read");
  const row = await findWorkspaceBackup(ctx, data.backupId);
  if (row.status !== "COMPLETED" || !row.storedFileId) {
    throw new ValidationError("This backup has no file to download.");
  }
  if (!isLockedMimeType(await readStoredMimeType(ctx, row.storedFileId))) return { locked: false };
  const { bytes } = await readStoredFile(ctx, row.storedFileId);
  await assertFilePassword(bytes, data.password);
  await getScopedDb(ctx).$transaction(async (tx) => {
    await writeAudit(tx, ctx, {
      action: "BACKUP_LOCKED_DOWNLOAD",
      resource: "backup",
      resourceId: row.id,
      summary: "Downloaded locked backup " + (row.name ?? row.id),
    });
  });
  return { locked: true };
}
