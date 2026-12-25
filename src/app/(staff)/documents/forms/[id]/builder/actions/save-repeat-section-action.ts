"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { saveRepeatSection } from "@/server/forms/save-repeat-section";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";
import { readNumber } from "./read-number";

// Saves the settings of a repeating section from the builder. A blank most-entries or total box means no limit or no total.
export async function saveRepeatSectionAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const formId = readText(formData, "formId");
    await saveRepeatSection(ctx, {
      formId,
      fieldId: readText(formData, "fieldId"),
      seenVersion: readText(formData, "seenVersion"),
      title: readText(formData, "title"),
      addLabel: readText(formData, "addLabel"),
      itemLabel: readText(formData, "itemLabel"),
      minItems: readNumber(formData, "minItems"),
      maxItems: readNumber(formData, "maxItems"),
      totalFieldKey: readText(formData, "totalFieldKey"),
      totalLabel: readText(formData, "totalLabel"),
      totalSuffix: readText(formData, "totalSuffix"),
      totalTarget: readNumber(formData, "totalTarget"),
    });
    revalidateForms(formId);
    return { ok: true, formId };
  } catch (err) {
    return mapActionError(err);
  }
}
