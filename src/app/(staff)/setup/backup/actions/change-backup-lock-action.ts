"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { changeBackupLock } from "@/server/backups/lock/change-backup-lock";
import { backupActionError } from "../_lib/backup-action-error";
import type { BackupActionState } from "../_lib/backup-action-state";
import { formText } from "../../_lib/form-text";

// Changes the backup password. Needs the current one. Earlier backups keep the password they were made with.
export async function changeBackupLockAction(_previous: BackupActionState, formData: FormData): Promise<BackupActionState> {
  try {
    const ctx = await requireCtx();
    await changeBackupLock(ctx, {
      currentPassword: formText(formData, "currentPassword"),
      newPassword: formText(formData, "newPassword"),
      confirmPassword: formText(formData, "confirmPassword"),
    });
    revalidatePath("/setup/backup");
    return {
      ok: true,
      message: "Password changed. New backups use it; earlier backups keep the password they were made with.",
    };
  } catch (err) {
    return backupActionError(err);
  }
}
