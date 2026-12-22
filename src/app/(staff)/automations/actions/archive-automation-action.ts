"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { archiveAutomation } from "@/server/automations/archive-automation";
import type { ActionResult } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateAutomations } from "../_lib/revalidate-automations";

// Archives an automation. Its history stays; steps still open go to Needs attention.
export async function archiveAutomationAction(_previous: ActionResult | null, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await archiveAutomation(ctx, { automationId: formText(formData, "automationId") ?? "" });
    revalidateAutomations();
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
