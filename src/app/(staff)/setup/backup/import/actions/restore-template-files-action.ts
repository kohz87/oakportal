"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { startTemplateFilesRestore } from "@/server/migration-import/template-files/start-template-files-restore";
import { backupActionError } from "../../_lib/backup-action-error";
import type { BackupActionState } from "../../_lib/backup-action-state";
import { formText } from "../../../_lib/form-text";
import { BUSY_MESSAGE } from "../_lib/busy-message";

// Starts putting back the missing Word files (templates and generated documents) from the backup, after the server has checked the person is an Admin.
export async function restoreTemplateFilesAction(_previous: BackupActionState, formData: FormData): Promise<BackupActionState> {
  try {
    const ctx = await requireCtx();
    const result = await startTemplateFilesRestore(ctx, { importId: formText(formData, "importId"), password: formText(formData, "password") });
    revalidatePath("/setup/backup/import");
    if (result.kind === "busy") return { ok: false, error: BUSY_MESSAGE };
    return { ok: true, message: "Restore started. The result appears on this card when it finishes." };
  } catch (err) {
    return backupActionError(err);
  }
}
