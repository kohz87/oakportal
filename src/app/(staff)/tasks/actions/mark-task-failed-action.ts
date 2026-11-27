"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { markTaskFailed } from "@/server/tasks/mark-task-failed";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";

// Marks a task as failed with the reason the person typed. The service checks the move and the reason.
export async function markTaskFailedAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await markTaskFailed(ctx, { taskId: formText(formData, "taskId") ?? "", reason: formText(formData, "reason") ?? "" });
    revalidatePath("/tasks", "layout");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
