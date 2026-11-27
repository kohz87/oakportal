"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { addPipelineStage } from "@/server/pipelines/add-pipeline-stage";
import { createPipelineDraft } from "@/server/pipelines/create-pipeline-draft";
import { getPipeline } from "@/server/pipelines/get-pipeline";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { STAGE_TYPE_OPTIONS, stageTypeLabel } from "../_lib/stage-type-labels";

// An "Add a stage" chip: appends a stage of that type to the end of the pipeline's draft, opening a draft first when
// none is open. The stage takes the type's name; the builder's Edit changes it.
export async function addStageChipAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    const pipelineId = formText(formData, "pipelineId") ?? "";
    const actionType = formText(formData, "actionType") ?? "";
    if (!STAGE_TYPE_OPTIONS.some((option) => option.value === actionType)) {
      return { ok: false, error: "Choose a stage type.", fieldErrors: {} };
    }
    const detail = await getPipeline(ctx, { pipelineId });
    let versionId = detail.versions.find((version) => version.isDraft)?.id;
    if (!versionId) {
      const draft = await createPipelineDraft(ctx, { pipelineId });
      versionId = "id" in draft ? draft.id : undefined;
    }
    if (!versionId) return { ok: false, error: "The draft could not be opened.", fieldErrors: {} };
    await addPipelineStage(ctx, { versionId, stage: { name: stageTypeLabel(actionType), actionType } });
    revalidatePath("/pipelines", "layout");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
