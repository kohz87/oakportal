"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { dryRunAutomation, type DryRunResult } from "@/server/automations/dry-run-automation";
import type { ActionResult } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";

// Tests the saved automation on one recent response. Writes nothing.
export async function testOnRecentEventAction(_previous: ActionResult<{ result: DryRunResult }> | null, formData: FormData): Promise<ActionResult<{ result: DryRunResult }>> {
  try {
    const ctx = await requireCtx();
    const result = await dryRunAutomation(ctx, {
      automationId: formText(formData, "automationId") ?? "",
      submissionId: formText(formData, "submissionId") ?? "",
    });
    return { ok: true, result };
  } catch (err) {
    return mapActionError(err);
  }
}
