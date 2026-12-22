"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { rerunAiReview } from "@/server/automations/rerun-ai-review";
import type { ActionResult } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateAutomations } from "../_lib/revalidate-automations";

// Asks the form's AI review automation for a fresh review of one response.
export async function rerunAiReviewAction(_previous: ActionResult | null, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await rerunAiReview(ctx, { submissionId: formText(formData, "submissionId") ?? "" });
    revalidateAutomations();
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
