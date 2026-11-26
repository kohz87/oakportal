import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { isLockedMimeType } from "@/lib/backup/lock/is-locked-mime-type";
import { openLockedBackupWithPassword } from "@/lib/backup/lock/open-locked-backup-with-password";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { findWorkspaceBackup } from "@/server/backups/find-workspace-backup";
import { PASSWORD_REFUSED } from "./assert-file-password";
import { restoreBackupSchema } from "./lock-schemas";
import { readStoredMimeType } from "./read-stored-mime-type";

// The plain gzip bytes of a completed backup, ready for readBackupManifest. A locked file is read only after a
// password is given, and is opened with that password alone (its own header gives the salt and scrypt settings).
export async function openBackupForRestore(ctx: Ctx, input: unknown): Promise<{ bytes: Uint8Array; locked: boolean }> {
  const data = parseOrThrow(restoreBackupSchema, input);
  await requirePermission(ctx, "backup", "read");
  const row = await findWorkspaceBackup(ctx, data.backupId);
  if (row.status !== "COMPLETED" || !row.storedFileId) {
    throw new ValidationError("Only a completed backup can be previewed.");
  }
  const locked = isLockedMimeType(await readStoredMimeType(ctx, row.storedFileId));
  if (!locked) {
    const { bytes } = await readStoredFile(ctx, row.storedFileId);
    return { bytes, locked: false };
  }
  if (!data.password) throw new ValidationError("Type the backup password to preview this backup.");
  const { bytes } = await readStoredFile(ctx, row.storedFileId);
  try {
    return { bytes: await openLockedBackupWithPassword(bytes, data.password), locked: true };
  } catch {
    throw new ValidationError(PASSWORD_REFUSED);
  }
}
