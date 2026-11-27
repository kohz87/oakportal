"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { RestoreReport } from "@/lib/backup/restore/restore-types";
import { restoreWorkspaceBackup } from "@/server/backups/restore-workspace-backup";
import { backupActionError } from "../_lib/backup-action-error";
import type { BackupActionState } from "../_lib/backup-action-state";

// Restores a backup over this workspace. The password is for a locked backup only; confirm is the typed word RESTORE.
export async function restoreBackupAction(
  backupId: string,
  password: string,
  confirm: string,
): Promise<BackupActionState & { report?: RestoreReport }> {
  try {
    const ctx = await requireCtx();
    const report = await restoreWorkspaceBackup(ctx, { backupId, password: password || undefined, confirm });
    revalidatePath("/", "layout");
    return { ok: true, report };
  } catch (err) {
    return backupActionError(err);
  }
}
