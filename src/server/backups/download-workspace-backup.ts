import type { Ctx } from "@/lib/ctx/types";
import { writeAudit } from "@/lib/audit/write-audit";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { backupIdSchema } from "./schemas";
import { findWorkspaceBackup } from "./find-workspace-backup";

// The stored archive of a completed backup, for the download route. Needs backup:read. The download is written to
// the audit log before the bytes are returned, so no archive leaves without a record.
export async function downloadWorkspaceBackup(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(backupIdSchema, input);
  await requirePermission(ctx, "backup", "read");
  const row = await findWorkspaceBackup(ctx, data.backupId);
  if (row.status !== "COMPLETED" || !row.storedFileId) {
    throw new ValidationError("This backup has no file to download.");
  }
  const { file, bytes } = await readStoredFile(ctx, row.storedFileId);
  await getScopedDb(ctx).$transaction(async (tx) => {
    await writeAudit(tx, ctx, {
      action: "BACKUP_DOWNLOADED",
      resource: "backup",
      resourceId: row.id,
      summary: "Downloaded backup " + (row.name ?? row.id),
    });
  });
  return { fileName: file.name, mimeType: file.mimeType, bytes };
}
