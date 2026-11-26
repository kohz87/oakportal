"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { backupActionError } from "../_lib/backup-action-error";
import type { BackupActionState } from "../_lib/backup-action-state";

// Starts a manual backup of the workspace. The backup row says whether it finished.
export async function createBackupAction(): Promise<BackupActionState & { id?: string }> {
  try {
    const ctx = await requireCtx();
    const row = await createWorkspaceBackup(ctx, {});
    revalidatePath("/setup/backup");
    if (row.status !== "COMPLETED") {
      return { ok: false, error: row.errorMessage ?? "The backup could not be finished.", id: row.id };
    }
    return { ok: true, id: row.id, message: "Backup finished" };
  } catch (err) {
    return backupActionError(err);
  }
}
