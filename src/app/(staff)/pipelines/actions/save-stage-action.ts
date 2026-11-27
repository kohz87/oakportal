"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { addPipelineStage } from "@/server/pipelines/add-pipeline-stage";
import { updatePipelineStage } from "@/server/pipelines/update-pipeline-stage";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { buildStageInput } from "../_lib/build-stage-input";
import { parseLimitDays } from "../_lib/parse-limit-days";
import { readFormSettings } from "../_lib/read-form-settings";
import { keptSettingsFor } from "../_lib/kept-settings-for";

// Adds a stage to the draft, or saves changes to an existing draft stage.
export async function saveStageAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    const actionType = formText(formData, "actionType") ?? "";
    const input = buildStageInput({
      name: formText(formData, "name") ?? "",
      description: formText(formData, "description") ?? null,
      actionType,
      isRequired: formData.get("isRequired") === "on",
      limitDays: parseLimitDays(formText(formData, "limitDays")),
      branchTargetId: formText(formData, "branchTargetId"),
      checklist: String(formData.get("checklist") ?? ""),
      settings: readFormSettings(formData, actionType),
      keptSettings: keptSettingsFor(formText(formData, "originalActionType"), actionType, formText(formData, "keptSettings")),
    });
    const stageId = formText(formData, "stageId");
    if (stageId) {
      await updatePipelineStage(ctx, { stageId, patch: input });
    } else {
      await addPipelineStage(ctx, { versionId: formText(formData, "versionId") ?? "", stage: input });
    }
    revalidatePath("/pipelines", "layout");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
