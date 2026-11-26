"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { updateTask } from "@/server/tasks/update-task";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";

// Saves the details form of a task. An empty company, owner or date clears the field. A field the form leaves out is not changed.
export async function updateTaskAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await updateTask(ctx, {
      taskId: formText(formData, "taskId") ?? "",
      title: formText(formData, "title") ?? "",
      description: formText(formData, "description") ?? null,
      companyId: formData.has("companyId") ? (formText(formData, "companyId") ?? null) : undefined,
      ownerId: formData.has("ownerId") ? (formText(formData, "ownerId") ?? null) : undefined,
      dueDate: formText(formData, "dueDate") ?? null,
      priority: formText(formData, "priority") ?? "MEDIUM",
    });
    revalidatePath("/tasks", "layout");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
