"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { ConflictError } from "@/lib/errors";
import { readRulesPatch } from "../_lib/read-rules-patch";
import { saveFormField } from "@/server/forms/save-form-field";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readChoiceSettings } from "../_lib/read-choice-settings";
import { readOptionRows } from "../_lib/read-option-rows";
import { readLines } from "@/app/(staff)/documents/forms/_lib/read-lines";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Saves everything in the question panel at once (one server change, all rules checked first). The record mapping, option
// list, rule (conditionJson) and setup (setupPatch) are sent only when the person changed them, so what the panel did not touch is kept.
export async function saveFormFieldAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  const formId = readText(formData, "formId");
  try {
    const ctx = await requireCtx();
    const mapTo = readText(formData, "mapTo");
    const presetId = readText(formData, "presetId");
    const mappingChanged = formData.has("mapTo") && mapTo !== readText(formData, "originalMapTo");
    const presetChanged = formData.has("presetId") && presetId !== readText(formData, "originalPresetId");
    const saved = await saveFormField(ctx, {
      formId,
      fieldId: readText(formData, "fieldId"),
      // Always sent, so a post without it is refused like any other version that is not the current one.
      seenVersion: readText(formData, "seenVersion"),
      // A box the panel did not show (the text of an information block) is not sent, so that content is left as stored.
      ...(formData.has("label") ? { label: readText(formData, "label") } : {}),
      isRequired: formData.get("isRequired") === "on",
      ...(formData.has("choices") ? { choices: readLines(readText(formData, "choices")) } : {}),
      ...(formData.has("optionRows") ? { options: readOptionRows(readText(formData, "optionRows")) } : {}),
      ...(formData.has("optionsOpenedWith") ? { optionsOpenedWith: readOptionRows(readText(formData, "optionsOpenedWith")) } : {}),
      ...readChoiceSettings(formData),
      // The panel marks that it posted its layout, so an older post without these never clears the new-row flag.
      ...(formData.has("layoutWidth") ? { layoutWidth: Number(readText(formData, "layoutWidth")) } : {}),
      ...(formData.get("layoutPosted") === "1" ? { layoutBreakBefore: formData.get("layoutBreakBefore") === "on" } : {}),
      // Sent only after the person changed the rule (the Conditions tab posts nothing otherwise), so a stored rule is never rewritten.
      ...(formData.has("conditionJson") ? { condition: JSON.parse(readText(formData, "conditionJson")) as unknown } : {}),
      ...(formData.has("setupPatch") ? { setupPatch: JSON.parse(readText(formData, "setupPatch")) as unknown } : {}),
      ...(mappingChanged ? { mapTo: mapTo || null } : {}),
      ...(presetChanged ? { presetId: presetId || null } : {}),
      ...readRulesPatch(formData),
    });
    revalidateForms(formId);
    return { ok: true, formId, ...(saved.note ? { note: saved.note } : {}) };
  } catch (err) {
    // A question changed by someone else is not drawn again here: that would swap what was typed for their version.
    if (!(err instanceof ConflictError)) revalidateForms(formId);
    return mapActionError(err);
  }
}
