"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { deleteWorkspaceBackup } from "@/server/backups/delete-workspace-backup";
import { backupActionError } from "../_lib/backup-action-error";
import type { BackupActionState } from "../_lib/backup-action-state";

export async function deleteBackupAction(backupId: string): Promise<BackupActionState> {
  try {
    const ctx = await requireCtx();
    await deleteWorkspaceBackup(ctx, { backupId });
    revalidatePath("/setup/backup");
    return { ok: true, message: "Backup deleted" };
  } catch (err) {
    return backupActionError(err);
  }
}
