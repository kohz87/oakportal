"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { formatDateTime } from "@/lib/time/format";
import { savePartialDraft } from "@/server/templates/save-partial-draft";
import { updatePartial } from "@/server/templates/update-partial";
import { actionErrorState } from "../../../_lib/action-error-state";
import { echoFormValues } from "@/app/(staff)/_shared/echo-form-values";
import { formText } from "../../../_lib/form-text";
import { parseJsonField } from "../../../_lib/parse-json-field";
import { readSeenVersion } from "../../../_lib/read-seen-version";
import { type PartialSeen } from "@/server/templates/require-partial-unchanged";
import type { TemplateActionState } from "../../../_lib/template-action-state";

// Publishes a partial (templates pick the new wording up on their next render), or with intent "draft" only keeps an unpublished draft.
export async function savePartialAction(_previous: TemplateActionState, formData: FormData): Promise<TemplateActionState> {
  const id = formText(formData, "id");
  let next: TemplateActionState["seen"];
  try {
    const ctx = await requireCtx();
    const input = {
      name: formText(formData, "name"),
      displayName: formText(formData, "displayName"),
      description: formText(formData, "description"),
      category: formText(formData, "category"),
      contentJson: parseJsonField(formData.get("contentJson")),
    };
    const seen: PartialSeen = { version: readSeenVersion(formData), draftSavedAt: formText(formData, "seenDraftAt") || null };
    if (formText(formData, "intent") === "draft") {
      const draft = await savePartialDraft(ctx, id, input, seen);
      revalidatePath("/setup/partials/" + id);
      return { ok: true, saved: "draft", savedAt: formatDateTime(new Date()), seen: { version: seen.version, draftSavedAt: draft.updatedAt.toISOString() } };
    }
    const published = await updatePartial(ctx, id, input, seen);
    if (published.kind === "done") next = { version: published.value.version, draftSavedAt: null };
  } catch (err) {
    return actionErrorState(err, echoFormValues(formData));
  }
  revalidatePath("/setup/partials");
  revalidatePath("/setup/partials/" + id);
  return { ok: true, savedAt: formatDateTime(new Date()), seen: next };
}
