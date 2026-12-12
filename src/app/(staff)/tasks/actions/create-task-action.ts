"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { summariseFieldErrors } from "@/lib/validation/summarise-field-errors";
import { createTask } from "@/server/tasks/create-task";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { newTaskErrors } from "./new-task-errors";

// Creates a task from the Create task dialog. It needs a company (or the explicit "Internal task" choice, which the server also checks).
// The title may be left empty: the service then names the task. Without a pipeline the task goes into the ad hoc pipeline.
export async function createTaskAction(_previous: ActionState, formData: FormData): Promise<ActionResult<{ taskId: string }>> {
  const title = formText(formData, "title") ?? "";
  const companyId = formText(formData, "companyId") ?? "";
  const fieldErrors = newTaskErrors({ companyId, noCompany: formData.get("noCompany") === "on" });
  if (Object.keys(fieldErrors).length > 0) return { ok: false, error: summariseFieldErrors(fieldErrors), fieldErrors };
  try {
    const ctx = await requireCtx();
    const result = await createTask(ctx, {
      title,
      companyId: companyId || null,
      internal: !companyId,
      ownerId: formText(formData, "ownerId") ?? null,
      dueDate: formText(formData, "dueDate") ?? null,
      priority: formText(formData, "priority") ?? "MEDIUM",
      pipelineVersionId: formText(formData, "pipelineVersionId"),
    });
    if (!("id" in result)) return { ok: false, error: "This task needs approval before it starts.", fieldErrors: {} };
    revalidatePath("/tasks", "layout");
    // Created from a company page, which lists its tasks too.
    if (companyId) revalidatePath("/companies/" + companyId);
    return { ok: true, taskId: result.id };
  } catch (err) {
    return mapActionError(err);
  }
}
