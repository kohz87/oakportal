"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { dismissStepRun } from "@/server/automations/dismiss-step-run";
import type { ActionResult } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateAutomations } from "../_lib/revalidate-automations";

// Dismisses a step that needs attention, with the note saying why. The run is closed.
export async function dismissStepAction(_previous: ActionResult | null, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await dismissStepRun(ctx, { stepRunId: formText(formData, "stepRunId") ?? "", note: String(formData.get("note") ?? "") });
    revalidateAutomations();
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
