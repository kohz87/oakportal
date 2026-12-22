"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { resumeStepWithCompany } from "@/server/automations/resume-step-with-company";
import type { ActionResult } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateAutomations } from "../_lib/revalidate-automations";

// Gives a step that waits for a company the company a person chose, and puts the step back in the queue.
export async function chooseCompanyAction(_previous: ActionResult | null, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await resumeStepWithCompany(ctx, { stepRunId: formText(formData, "stepRunId") ?? "", companyId: formText(formData, "companyId") ?? "" });
    revalidateAutomations();
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
