"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { removePipelineStage } from "@/server/pipelines/remove-pipeline-stage";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";

// Removes a stage from the draft. Branches that pointed at it are dropped.
export async function removeStageAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await removePipelineStage(ctx, { stageId: formText(formData, "stageId") ?? "" });
    revalidatePath("/pipelines", "layout");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
