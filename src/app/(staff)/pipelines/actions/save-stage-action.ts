"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { summariseFieldErrors } from "@/lib/validation/summarise-field-errors";
import { addPipelineStage } from "@/server/pipelines/add-pipeline-stage";
import { updatePipelineStage } from "@/server/pipelines/update-pipeline-stage";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { stripErrorPrefix } from "../../_shared/strip-error-prefix";
import { readStageForm } from "../_lib/read-stage-form";

// Adds a stage to the draft, or saves changes to an existing draft stage. Every wrong field comes back together, named
// as the form names its inputs.
export async function saveStageAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    const { input, errors } = readStageForm(formData);
    if (!input) return { ok: false, error: summariseFieldErrors(errors), fieldErrors: errors };
    const stageId = formText(formData, "stageId");
    if (stageId) {
      await updatePipelineStage(ctx, { stageId, patch: input });
    } else {
      await addPipelineStage(ctx, { versionId: formText(formData, "versionId") ?? "", stage: input });
    }
    revalidatePath("/pipelines", "layout");
    return { ok: true };
  } catch (err) {
    return stripErrorPrefix(mapActionError(err), ["stage.", "patch."]);
  }
}
