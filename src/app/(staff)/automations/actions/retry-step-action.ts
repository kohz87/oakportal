"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { RetryNeedsConfirmError } from "@/server/automations/retry-needs-confirm-error";
import { retryStepRun } from "@/server/automations/retry-step-run";
import type { ActionFailure, ActionResult } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateAutomations } from "../_lib/revalidate-automations";

export type RetryActionResult = ActionResult | (ActionFailure & { needsConfirm: true });

// Puts a step that needs attention back in the queue. needsConfirm asks the person to press "Retry anyway".
export async function retryStepAction(_previous: RetryActionResult | null, formData: FormData): Promise<RetryActionResult> {
  try {
    const ctx = await requireCtx();
    await retryStepRun(ctx, { stepRunId: formText(formData, "stepRunId") ?? "", confirmed: formText(formData, "confirmed") === "yes" });
    revalidateAutomations();
    return { ok: true };
  } catch (err) {
    if (err instanceof RetryNeedsConfirmError) return { ...mapActionError(err), needsConfirm: true };
    return mapActionError(err);
  }
}
