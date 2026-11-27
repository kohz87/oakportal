"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { confirmAgentStageReport } from "@/server/tasks/stages/confirm-agent-stage-report";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";

// Agent step stage: a person confirms Score's done report and completes the stage.
export async function confirmAgentStageReportAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await confirmAgentStageReport(ctx, { stageId: formText(formData, "stageId") ?? "", reportedAt: formText(formData, "reportedAt") ?? "" });
    revalidatePath("/tasks", "layout");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
