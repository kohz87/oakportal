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
import { takePasswordCheck } from "./take-password-check";

export type LockedDownload = { fileName: string; mimeType: string; bytes: Uint8Array };

// The download of a locked backup: the typed password must open it (rate limited, checked before the file is read in full),
// and then the file itself is returned, so there is no flag to trust and the file is read once. Plain backups return
// { locked: false } and go through downloadWorkspaceBackup. Writes BACKUP_LOCKED_DOWNLOAD and BACKUP_DOWNLOADED in one
// transaction before the bytes are returned.
export async function confirmLockedDownload(
  ctx: Ctx,
  input: unknown,
): Promise<{ locked: false } | { locked: true; file: LockedDownload }> {
  const data = parseOrThrow(lockedDownloadSchema, input);
  await requirePermission(ctx, "backup", "read");
  const row = await findWorkspaceBackup(ctx, data.backupId);
  if (row.status !== "COMPLETED" || !row.storedFileId) {
    throw new ValidationError("This backup has no file to download.");
  }
  if (!isLockedMimeType(await readStoredMimeType(ctx, row.storedFileId))) return { locked: false };
  await takePasswordCheck(ctx, row.id);
  const { file, bytes } = await readStoredFile(ctx, row.storedFileId);
  await assertFilePassword(bytes, data.password);
  await getScopedDb(ctx).$transaction(async (tx) => {
    const name = row.name ?? row.id;
    await writeAudit(tx, ctx, {
      action: "BACKUP_LOCKED_DOWNLOAD",
      resource: "backup",
      resourceId: row.id,
      summary: "Downloaded locked backup " + name,
    });
    await writeAudit(tx, ctx, {
      action: "BACKUP_DOWNLOADED",
      resource: "backup",
      resourceId: row.id,
      summary: "Downloaded backup " + name,
    });
  });
  return { locked: true, file: { fileName: file.name, mimeType: file.mimeType, bytes } };
}
