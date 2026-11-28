"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { removeOakcloudImportFile } from "@/server/migration-import/remove/remove-oakcloud-import-file";
import { backupActionError } from "../../_lib/backup-action-error";
import type { BackupActionState } from "../../_lib/backup-action-state";
import { formText } from "../../../_lib/form-text";

// Deletes the stored backup file. The import row and its reports stay.
export async function removeOakcloudImportFileAction(_previous: BackupActionState, formData: FormData): Promise<BackupActionState> {
  try {
    const ctx = await requireCtx();
    await removeOakcloudImportFile(ctx, formText(formData, "importId"));
    revalidatePath("/setup/backup/import");
    return { ok: true, message: "File removed. The report is kept." };
  } catch (err) {
    return backupActionError(err);
  }
}
