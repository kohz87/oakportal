"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { removeBackupLock } from "@/server/backups/lock/remove-backup-lock";
import { backupActionError } from "../_lib/backup-action-error";
import type { BackupActionState } from "../_lib/backup-action-state";
import { formText } from "../../_lib/form-text";

// Removes the backup password. Needs the current one. Locked backups made earlier still need their password.
export async function removeBackupLockAction(_previous: BackupActionState, formData: FormData): Promise<BackupActionState> {
  try {
    const ctx = await requireCtx();
    await removeBackupLock(ctx, { currentPassword: formText(formData, "currentPassword") });
    revalidatePath("/setup/backup");
    return { ok: true, message: "Backup password removed. New backups are not locked." };
  } catch (err) {
    return backupActionError(err);
  }
}
