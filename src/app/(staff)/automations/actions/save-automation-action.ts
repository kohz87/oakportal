"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { ValidationError } from "@/lib/errors";
import { updateAutomation } from "@/server/automations/update-automation";
import type { ActionResult } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateAutomations } from "../_lib/revalidate-automations";

// Saves the whole draft of one automation. The builder sends its state as one JSON field, checked again on the server.
export async function saveAutomationAction(_previous: ActionResult | null, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    const automationId = formText(formData, "automationId") ?? "";
    const raw = formText(formData, "payload") ?? "";
    let draft: unknown;
    try {
      draft = JSON.parse(raw);
    } catch {
      throw new ValidationError("The automation could not be read. Reload the page and try again.");
    }
    await updateAutomation(ctx, { ...(draft as Record<string, unknown>), automationId });
    revalidateAutomations();
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
