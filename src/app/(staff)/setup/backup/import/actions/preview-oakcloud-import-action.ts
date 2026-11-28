"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { startOakcloudPreview } from "@/server/migration-import/preview/start-oakcloud-preview";
import { backupActionError } from "../../_lib/backup-action-error";
import type { BackupActionState } from "../../_lib/backup-action-state";
import { formText } from "../../../_lib/form-text";
import { BUSY_MESSAGE } from "../_lib/busy-message";

// Starts a preview in the background. The password is read from the form for this one run and never stored.
export async function previewOakcloudImportAction(_previous: BackupActionState, formData: FormData): Promise<BackupActionState> {
  try {
    const ctx = await requireCtx();
    const result = await startOakcloudPreview(ctx, {
      importId: formText(formData, "importId"),
      password: formText(formData, "password"),
    });
    revalidatePath("/setup/backup/import");
    if (result.kind === "busy") return { ok: false, error: BUSY_MESSAGE };
    return { ok: true, message: "Preview started. The report appears here when it finishes." };
  } catch (err) {
    return backupActionError(err);
  }
}
