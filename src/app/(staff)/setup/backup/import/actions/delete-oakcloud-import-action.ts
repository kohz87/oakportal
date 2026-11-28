"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { deleteOakcloudImport } from "@/server/migration-import/remove/delete-oakcloud-import";
import { backupActionError } from "../../_lib/backup-action-error";
import type { BackupActionState } from "../../_lib/backup-action-state";
import { formText } from "../../../_lib/form-text";

// Deletes an import entry, its file and its reports. Imported data stays.
export async function deleteOakcloudImportAction(_previous: BackupActionState, formData: FormData): Promise<BackupActionState> {
  try {
    const ctx = await requireCtx();
    await deleteOakcloudImport(ctx, formText(formData, "importId"));
    revalidatePath("/setup/backup/import");
    return { ok: true, message: "Entry deleted." };
  } catch (err) {
    return backupActionError(err);
  }
}
