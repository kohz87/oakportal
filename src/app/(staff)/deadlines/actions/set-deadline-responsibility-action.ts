"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { setDeadlineResponsibility } from "@/server/deadlines/set-deadline-responsibility";
import type { ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { isProposalResult } from "../../_shared/is-proposal-result";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateWork } from "../../_shared/revalidate-work";

// Records who files the deadline. The provider name is only kept when the responsibility is an external provider.
export async function setDeadlineResponsibilityAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await requireCtx();
    const responsibility = formText(formData, "filingResponsibility") ?? "";
    const result = await setDeadlineResponsibility(ctx, {
      deadlineId: formText(formData, "deadlineId") ?? "",
      filingResponsibility: responsibility,
      filingProviderName: responsibility === "EXTERNAL_PROVIDER" ? (formText(formData, "filingProviderName") ?? null) : null,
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
