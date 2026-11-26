"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { formatDateTime } from "@/lib/time/format";
import { updatePartial } from "@/server/templates/update-partial";
import { actionErrorState } from "../../../_lib/action-error-state";
import { echoFormValues } from "../../../_lib/echo-form-values";
import { formText } from "../../../_lib/form-text";
import { parseJsonField } from "../../../_lib/parse-json-field";
import type { TemplateActionState } from "../../../_lib/template-action-state";

// Saves a partial. Templates that use it pick the new wording up on their next render.
export async function savePartialAction(_previous: TemplateActionState, formData: FormData): Promise<TemplateActionState> {
  const id = formText(formData, "id");
  try {
    const ctx = await requireCtx();
    await updatePartial(ctx, id, {
      name: formText(formData, "name"),
      displayName: formText(formData, "displayName"),
      description: formText(formData, "description"),
      category: formText(formData, "category"),
      contentJson: parseJsonField(formData.get("contentJson")),
    });
  } catch (err) {
    return actionErrorState(err, echoFormValues(formData));
  }
  revalidatePath("/setup/partials");
  revalidatePath("/setup/partials/" + id);
  return { ok: true, savedAt: formatDateTime(new Date()) };
}
