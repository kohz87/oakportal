import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { backupIdSchema } from "./schemas";
import { findWorkspaceBackup } from "./find-workspace-backup";

// The stored archive of a completed backup, for the download route. Needs backup:read.
export async function downloadWorkspaceBackup(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(backupIdSchema, input);
  await requirePermission(ctx, "backup", "read");
  const row = await findWorkspaceBackup(ctx, data.backupId);
  if (row.status !== "COMPLETED" || !row.storedFileId) {
    throw new ValidationError("This backup has no file to download.");
  }
  const { file, bytes } = await readStoredFile(ctx, row.storedFileId);
  return { fileName: file.name, mimeType: file.mimeType, bytes };
}
