"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { tickChecklistItem } from "@/server/tasks/tick-checklist-item";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";

// Ticks or unticks one checklist item of a stage.
export async function tickChecklistAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await tickChecklistItem(ctx, {
      checklistItemId: formText(formData, "checklistItemId") ?? "",
      isCompleted: formText(formData, "isCompleted") === "true",
    });
    revalidatePath("/tasks", "layout");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
