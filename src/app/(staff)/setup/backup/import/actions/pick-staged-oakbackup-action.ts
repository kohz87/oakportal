"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { pickStagedOakbackup } from "@/server/migration-import/staged/pick-staged-oakbackup";
import { backupActionError } from "../../_lib/backup-action-error";
import type { BackupActionState } from "../../_lib/backup-action-state";
import { formText } from "../../../_lib/form-text";

// Adds a file that is already in the imports folder as a new import. The file is checked and hashed, not moved.
export async function pickStagedOakbackupAction(_previous: BackupActionState, formData: FormData): Promise<BackupActionState> {
  try {
    const ctx = await requireCtx();
    await pickStagedOakbackup(ctx, formText(formData, "name"));
    revalidatePath("/setup/backup/import");
    return { ok: true, message: "File added. Preview it below." };
  } catch (err) {
    return backupActionError(err);
  }
}
