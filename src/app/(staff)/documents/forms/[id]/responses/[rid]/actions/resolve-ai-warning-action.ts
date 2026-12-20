"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";
import { resolveAiWarning } from "@/server/forms/resolve-ai-warning";

// Clears a response's AI warning for the signed-in person. Revalidates the response and the form's list.
export async function resolveAiWarningAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    const formId = String(formData.get("formId") ?? "");
    const submissionId = String(formData.get("submissionId") ?? "");
    const reason = String(formData.get("reason") ?? "");
    await resolveAiWarning(ctx, { formId, submissionId, reason });
    revalidateForms(formId);
    revalidatePath("/documents/forms/" + formId + "/responses/" + submissionId);
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
