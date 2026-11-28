"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { setBackupLock } from "@/server/backups/lock/set-backup-lock";
import { backupActionError } from "../_lib/backup-action-error";
import type { BackupActionState } from "../_lib/backup-action-state";
import { formText } from "../../_lib/form-text";

// Sets the backup password. The typed text is never logged, audited or returned.
export async function setBackupLockAction(_previous: BackupActionState, formData: FormData): Promise<BackupActionState> {
  try {
    const ctx = await requireCtx();
    await setBackupLock(ctx, {
      password: formText(formData, "password"),
      confirmPassword: formText(formData, "confirmPassword"),
    });
    revalidatePath("/setup/backup");
    return { ok: true, message: "Backup password set. New backups are locked with it." };
  } catch (err) {
    return backupActionError(err);
  }
}
