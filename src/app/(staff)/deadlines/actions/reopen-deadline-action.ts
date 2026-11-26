"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { reopenDeadline } from "@/server/deadlines/reopen-deadline";
import type { ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { isProposalResult } from "../../_shared/is-proposal-result";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateWork } from "../../_shared/revalidate-work";

// Reopens a filed or waived deadline. The proof and waiver fields are cleared by the service.
export async function reopenDeadlineAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await requireCtx();
    const result = await reopenDeadline(ctx, { deadlineId: formText(formData, "deadlineId") ?? "" });
    if (isProposalResult(result)) {
      return { ok: false, error: "This change was sent for approval instead of being applied.", fieldErrors: {} };
    }
  } catch (err) {
    return mapActionError(err);
  }
  revalidateWork();
  return { ok: true };
}
