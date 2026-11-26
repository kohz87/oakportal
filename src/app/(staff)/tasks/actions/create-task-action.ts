"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createTask } from "@/server/tasks/create-task";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";

// Creates a task from the New task dialog. Without a pipeline the task goes into the ad hoc pipeline.
export async function createTaskAction(_previous: ActionState, formData: FormData): Promise<ActionResult<{ taskId: string }>> {
  try {
    const ctx = await requireCtx();
    const result = await createTask(ctx, {
      title: formText(formData, "title") ?? "",
      companyId: formText(formData, "companyId") ?? null,
      ownerId: formText(formData, "ownerId") ?? null,
      dueDate: formText(formData, "dueDate") ?? null,
      priority: formText(formData, "priority") ?? "MEDIUM",
      pipelineVersionId: formText(formData, "pipelineVersionId"),
    });
    if (!("id" in result)) return { ok: false, error: "This task needs approval before it starts.", fieldErrors: {} };
    revalidatePath("/tasks", "layout");
    return { ok: true, taskId: result.id };
  } catch (err) {
    return mapActionError(err);
  }
}
