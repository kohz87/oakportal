"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createPipeline } from "@/server/pipelines/create-pipeline";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";

// Creates a pipeline with an empty draft version 1.
export async function createPipelineAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionResult<{ pipelineId: string }>> {
  try {
    const ctx = await requireCtx();
    const result = await createPipeline(ctx, {
      name: formText(formData, "name") ?? "",
      description: formText(formData, "description") ?? null,
    });
    if (!("id" in result)) return { ok: false, error: "This pipeline needs approval before it is created.", fieldErrors: {} };
    revalidatePath("/pipelines", "layout");
    return { ok: true, pipelineId: result.id };
  } catch (err) {
    return mapActionError(err);
  }
}
