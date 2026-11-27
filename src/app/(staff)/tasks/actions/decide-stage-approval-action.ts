"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { decideStageApproval } from "@/server/tasks/stages/decide-stage-approval";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";

// Approval stage: the approver approves or rejects with a note.
export async function decideStageApprovalAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await decideStageApproval(ctx, {
      stageId: formText(formData, "stageId") ?? "",
      decision: formText(formData, "decision") ?? "",
      note: formText(formData, "note") ?? null,
      asManager: formText(formData, "asManager") === "1",
    });
    revalidatePath("/tasks", "layout");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
