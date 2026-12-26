"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { resumeStepWithTemplate } from "@/server/automations/resume-step-with-template";
import type { ActionResult } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateAutomations } from "../_lib/revalidate-automations";

// Gives a step whose template is gone the template a person chose, and puts the step back in the queue.
export async function chooseTemplateAction(_previous: ActionResult | null, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await resumeStepWithTemplate(ctx, { stepRunId: formText(formData, "stepRunId") ?? "", templateId: formText(formData, "templateId") ?? "" });
    revalidateAutomations();
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
