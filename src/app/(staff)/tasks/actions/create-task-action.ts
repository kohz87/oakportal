"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { buildTaskTitle } from "@/server/tasks/build-task-title";
import { createTask } from "@/server/tasks/create-task";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";

// Creates a task from the New task dialog. Without a pipeline the task goes into the ad hoc pipeline.
export async function createTaskAction(_previous: ActionState, formData: FormData): Promise<ActionResult<{ taskId: string }>> {
  try {
    const ctx = await requireCtx();
    // The title is built here from the checked pipeline and company; any title in the form is ignored.
    const companyId = formText(formData, "companyId") ?? null;
    const pipelineVersionId = formText(formData, "pipelineVersionId");
    const title = await buildTaskTitle(ctx, { pipelineVersionId, companyId });
    const result = await createTask(ctx, {
      title,
      companyId,
      ownerId: formText(formData, "ownerId") ?? null,
      dueDate: formText(formData, "dueDate") ?? null,
      priority: formText(formData, "priority") ?? "MEDIUM",
      pipelineVersionId,
    });
    if (!("id" in result)) return { ok: false, error: "This task needs approval before it starts.", fieldErrors: {} };
    revalidatePath("/tasks", "layout");
    return { ok: true, taskId: result.id };
  } catch (err) {
    return mapActionError(err);
  }
}
