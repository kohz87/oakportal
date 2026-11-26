"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { waiveDeadline } from "@/server/deadlines/waive-deadline";
import type { ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { isProposalResult } from "../../_shared/is-proposal-result";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateWork } from "../../_shared/revalidate-work";

// Waives an open deadline with a reason. A waived deadline can be reopened later.
export async function waiveDeadlineAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await requireCtx();
    const result = await waiveDeadline(ctx, {
      deadlineId: formText(formData, "deadlineId") ?? "",
      reason: formText(formData, "reason") ?? "",
    });
    if (isProposalResult(result)) {
      return { ok: false, error: "This change was sent for approval instead of being applied.", fieldErrors: {} };
    }
  } catch (err) {
    return mapActionError(err);
  }
  revalidateWork();
  return { ok: true };
}
