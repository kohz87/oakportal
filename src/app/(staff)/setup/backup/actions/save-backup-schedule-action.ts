"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { saveBackupSchedule } from "@/server/backups/save-backup-schedule";
import { readScheduleFrequency } from "../_lib/read-schedule-frequency";
import { backupActionError } from "../_lib/backup-action-error";
import type { BackupActionState } from "../_lib/backup-action-state";

// Reads the schedule form. The keep count arrives as text and is checked by the service.
export async function saveBackupScheduleAction(
  _previous: BackupActionState,
  formData: FormData,
): Promise<BackupActionState> {
  try {
    const ctx = await requireCtx();
    const keepText = String(formData.get("keep") ?? "").trim();
    await saveBackupSchedule(ctx, {
      // "Off" in How often switches the schedule off; a missing or unknown value is refused.
      ...readScheduleFrequency(formData.get("frequency")),
      time: String(formData.get("time") ?? ""),
      keep: /^-?\d+$/.test(keepText) ? Number(keepText) : Number.NaN,
    });
    revalidatePath("/setup/backup");
    return { ok: true, message: "Schedule saved" };
  } catch (err) {
    return backupActionError(err);
  }
}
