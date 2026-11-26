"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { reorderPipelineStages } from "@/server/pipelines/reorder-pipeline-stages";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { parseIdList } from "../_lib/parse-id-list";

// Saves a new stage order for a draft. The list must name every stage once.
export async function moveStageAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  const stageIds = parseIdList(formText(formData, "stageIds"));
  if (!stageIds) return { ok: false, error: "The stage order could not be read.", fieldErrors: {} };
  try {
    const ctx = await requireCtx();
    await reorderPipelineStages(ctx, { versionId: formText(formData, "versionId") ?? "", stageIds });
    revalidatePath("/pipelines", "layout");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
