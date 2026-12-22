"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { createAutomation } from "@/server/automations/create-automation";
import type { ActionResult } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateAutomations } from "../_lib/revalidate-automations";

// Starts a new automation as a draft. The form then goes to its builder page.
export async function createAutomationAction(_previous: ActionResult<{ id: string }> | null, formData: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireCtx();
    const created = await createAutomation(ctx, {
      name: formText(formData, "name") ?? "",
      trigger: formText(formData, "trigger") ?? "",
      formId: formText(formData, "formId") ?? null,
    });
    revalidateAutomations();
    return { ok: true, id: created.id };
  } catch (err) {
    return mapActionError(err);
  }
}
