"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { deadRefsNote } from "@/lib/templates/sections/dead-refs-note";
import { formatDateTime } from "@/lib/time/format";
import { updateTemplate } from "@/server/templates/update-template";
import { actionErrorState } from "../../../_lib/action-error-state";
import { echoFormValues } from "@/app/(staff)/_shared/echo-form-values";
import { formText } from "../../../_lib/form-text";
import { parseJsonField } from "../../../_lib/parse-json-field";
import { readSeenVersion } from "../../../_lib/read-seen-version";
import type { TemplateActionState } from "../../../_lib/template-action-state";

// Saves the template's details and its document as the next version. Refused when someone else has saved since the page opened. The
// result says when a reference points to a deleted section.
export async function saveTemplateAction(_previous: TemplateActionState, formData: FormData): Promise<TemplateActionState> {
  const id = formText(formData, "id");
  let version: number;
  let note: string | null;
  try {
    const ctx = await requireCtx();
    const { value } = await updateTemplate(ctx, id, {
      name: formText(formData, "name"),
      description: formText(formData, "description"),
      category: formText(formData, "category"),
      pageSize: formText(formData, "pageSize"),
      contentJson: parseJsonField(formData.get("contentJson")),
    }, readSeenVersion(formData));
    version = value.version;
    note = isTiptapNode(value.contentJson) ? deadRefsNote(value.contentJson) : null;
  } catch (err) {
    return actionErrorState(err, echoFormValues(formData));
  }
  revalidatePath("/setup/templates");
  revalidatePath("/setup/templates/" + id);
  return { ok: true, savedAt: formatDateTime(new Date()), seen: { version, draftSavedAt: null }, ...(note ? { note } : {}) };
}
