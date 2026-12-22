"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { ValidationError } from "@/lib/errors";
import { saveTemplateFieldTypes } from "@/server/templates/save-template-field-types";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Saves the Field types card of one template (the form posts the rows as input). Refreshes the template page on success.
export async function saveFieldTypesAction(input: unknown): Promise<ActionResult<{ version: number }>> {
  try {
    const ctx = await requireCtx();
    // Without the version the page showed, the save could overwrite a colleague's change.
    if (!(input as { seenVersion?: unknown } | null)?.seenVersion) throw new ValidationError("This page is out of date. Reload it and try again.");
    const result = await saveTemplateFieldTypes(ctx, input);
    const templateId = (input as { templateId?: unknown } | null)?.templateId;
    if (typeof templateId === "string") revalidatePath("/setup/templates/" + templateId);
    return { ok: true, version: result.version };
  } catch (err) {
    return mapActionError(err);
  }
}
