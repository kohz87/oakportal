"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createStageService } from "@/server/tasks/stages/create-stage-service";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";

// Create service stage: creates the client service and completes the stage.
export async function createStageServiceAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await createStageService(ctx, { stageId: formText(formData, "stageId") ?? "" });
    revalidatePath("/tasks", "layout");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
