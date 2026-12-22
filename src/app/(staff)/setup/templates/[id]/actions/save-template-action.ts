"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { formatDateTime } from "@/lib/time/format";
import { updateTemplate } from "@/server/templates/update-template";
import { actionErrorState } from "../../../_lib/action-error-state";
import { echoFormValues } from "@/app/(staff)/_shared/echo-form-values";
import { formText } from "../../../_lib/form-text";
import { parseJsonField } from "../../../_lib/parse-json-field";
import { readSeenVersion } from "../../../_lib/read-seen-version";
import type { TemplateActionState } from "../../../_lib/template-action-state";

// Saves the template's details and its document as the next version. Refused when someone else has saved since the page opened.
export async function saveTemplateAction(_previous: TemplateActionState, formData: FormData): Promise<TemplateActionState> {
  const id = formText(formData, "id");
  let version: number;
  try {
    const ctx = await requireCtx();
    const saved = await updateTemplate(ctx, id, {
      name: formText(formData, "name"),
      description: formText(formData, "description"),
      category: formText(formData, "category"),
      pageSize: formText(formData, "pageSize"),
      contentJson: parseJsonField(formData.get("contentJson")),
    }, readSeenVersion(formData));
    version = saved.value.version;
  } catch (err) {
    return actionErrorState(err, echoFormValues(formData));
  }
  revalidatePath("/setup/templates");
  revalidatePath("/setup/templates/" + id);
  return { ok: true, savedAt: formatDateTime(new Date()), seen: { version, draftSavedAt: null } };
}
