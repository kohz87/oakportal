"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { EnableRefusedError } from "@/server/automations/enable-refused-error";
import { turnOnFormAiReview } from "@/server/automations/turn-on-form-ai-review";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateAutomations } from "../_lib/revalidate-automations";
import type { EnableActionResult } from "./enable-automation-action";

// Makes and turns on the AI review automation of one form. When it cannot be turned on, the result lists every problem in plain words.
export async function turnOnAiReviewAction(_previous: EnableActionResult | null, formData: FormData): Promise<EnableActionResult> {
  try {
    const ctx = await requireCtx();
    await turnOnFormAiReview(ctx, { formId: formText(formData, "formId") ?? "" });
    revalidateAutomations();
    return { ok: true };
  } catch (err) {
    if (err instanceof EnableRefusedError) return { ok: false, error: "AI review cannot be turned on yet.", problems: err.problems };
    const failed = mapActionError(err);
    return { ok: false, error: failed.error, problems: [] };
  }
}
