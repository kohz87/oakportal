"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { isStatusChange } from "./is-status-change";
import { STATUS_CHANGES } from "./task-status-changes";

// Pauses, resumes, completes, marks waiting on the client, retries or reopens a task. Cancel needs a reason, so it has its own action. The service checks whether the move is allowed.
export async function setTaskStatusAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  const taskId = formText(formData, "taskId") ?? "";
  const change = formText(formData, "action") ?? "";
  if (!isStatusChange(change)) return { ok: false, error: "Choose a status change.", fieldErrors: {} };
  try {
    const ctx = await requireCtx();
    await STATUS_CHANGES[change](ctx, { taskId });
    revalidatePath("/tasks", "layout");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
