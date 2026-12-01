"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { cancelTask } from "@/server/tasks/cancel-task";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";

// Cancels a task with the reason the person typed. The service checks the move and refuses a blank reason.
export async function cancelTaskAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await cancelTask(ctx, { taskId: formText(formData, "taskId") ?? "", reason: formText(formData, "reason") ?? "" });
    revalidatePath("/tasks", "layout");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
