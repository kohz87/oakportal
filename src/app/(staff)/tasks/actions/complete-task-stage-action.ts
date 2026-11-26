"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { completeTaskStage } from "@/server/tasks/complete-task-stage";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { buildStageOutcome } from "../_lib/build-stage-outcome";

// Completes one stage with its outcome (when the stage type has one) and any notes.
export async function completeTaskStageAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  const outcomeType = formText(formData, "outcomeType");
  try {
    const ctx = await requireCtx();
    await completeTaskStage(ctx, {
      stageId: formText(formData, "stageId") ?? "",
      outcome: outcomeType ? buildStageOutcome(outcomeType, formText(formData, "recordId")) : undefined,
      notes: formText(formData, "notes") ?? null,
    });
    revalidatePath("/tasks", "layout");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
