"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { startOakcloudImport } from "@/server/migration-import/import/start-oakcloud-import";
import { backupActionError } from "../../_lib/backup-action-error";
import type { BackupActionState } from "../../_lib/backup-action-state";
import { formText } from "../../../_lib/form-text";
import { BUSY_MESSAGE } from "../_lib/busy-message";

// Starts the real import in the background, after the server has checked the preview gate and the typed word.
export async function startOakcloudImportAction(_previous: BackupActionState, formData: FormData): Promise<BackupActionState> {
  try {
    const ctx = await requireCtx();
    const result = await startOakcloudImport(ctx, {
      importId: formText(formData, "importId"),
      password: formText(formData, "password"),
      confirmation: formText(formData, "confirmation"),
    });
    revalidatePath("/setup/backup/import");
    if (result.kind === "busy") return { ok: false, error: BUSY_MESSAGE };
    return { ok: true, message: "Import started. The report appears here when it finishes." };
  } catch (err) {
    return backupActionError(err);
  }
}
