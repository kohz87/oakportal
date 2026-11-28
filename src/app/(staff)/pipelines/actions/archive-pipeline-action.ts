"use server";

import { revalidatePath } from "next/cache";
import { isProposed } from "@/lib/proposals/is-proposed";
import { requireCtx } from "@/lib/auth/require-ctx";
import { archivePipeline } from "@/server/pipelines/archive-pipeline";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";

// Archives a pipeline; existing tasks keep working.
export async function archivePipelineAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    const result = await archivePipeline(ctx, { pipelineId: formText(formData, "pipelineId") ?? "" });
    if (isProposed(result)) return { ok: false, error: "This change needs approval before it applies.", fieldErrors: {} };
    revalidatePath("/pipelines", "layout");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
