"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { previewWorkspaceRestore } from "@/server/backups/preview-workspace-restore";
import type { RestorePreview } from "@/server/backups/restore-preview-types";
import { backupActionError } from "../_lib/backup-action-error";
import type { BackupActionState } from "../_lib/backup-action-state";

// Compares a backup with the live workspace. Changes nothing. The password is for a locked backup only.
export async function previewRestoreAction(
  backupId: string,
  password?: string,
): Promise<BackupActionState & { preview?: RestorePreview }> {
  try {
    const ctx = await requireCtx();
    const preview = await previewWorkspaceRestore(ctx, { backupId, password: password || undefined });
    return { ok: true, preview };
  } catch (err) {
    return backupActionError(err);
  }
}
