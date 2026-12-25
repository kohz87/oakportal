import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { mergeFieldValidation } from "@/lib/forms/validation/merge-field-validation";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadFieldOrThrow } from "./load-field-or-throw";
import { loadFormOrThrow } from "./load-form-or-throw";
import { readRepeatSections } from "./repeat/read-repeat-sections";
import { requireQuestionUnchanged } from "./require-question-unchanged";
import { saveRepeatSectionSchema } from "./repeat-schemas";
import { toInputJson } from "./to-input-json";
import { updateUnchangedQuestion } from "./update-unchanged-question";

// Saves the settings of one repeating section (its start marker). Only the keys the section form owns change; every other key
// in the marker's validation stays. A blank box removes its key, which then reads as the default.
// A save on top of somebody else's change is refused.
export async function saveRepeatSection(ctx: Ctx, input: unknown): Promise<void> {
  const data = parseOrThrow(saveRepeatSectionSchema, input);
  await requirePermission(ctx, "forms", "update");
  const form = await loadFormOrThrow(ctx, data.formId);
  const field = await loadFieldOrThrow(ctx, form.id, data.fieldId);
  requireQuestionUnchanged(data.seenVersion, field);
  if (field.inputType !== "repeat_start") throw new ValidationError("That is not a repeating section.");
  if (data.maxItems !== null && data.maxItems < data.minItems) {
    throw new ValidationError("The most cannot be less than the fewest.", { maxItems: ["The most cannot be less than the fewest."] });
  }
  const scoped = getScopedDb(ctx);
  const rows = await scoped.formField.findMany({ where: { formId: form.id }, orderBy: { position: "asc" } });
  const section = readRepeatSections(rows).find((candidate) => candidate.start.id === field.id);
  const totalKey = data.totalFieldKey.trim();
  // The total question already saved stays allowed even when it is not one the picker lists, so a save never erases it.
  const unchangedTotal = section?.settings.total?.fieldKey === totalKey;
  if (totalKey !== "" && !unchangedTotal && !(section?.fields ?? []).some((member) => member.key === totalKey)) {
    throw new ValidationError("Pick a question inside the section.", { totalFieldKey: ["Pick a question inside the section."] });
  }
  const patch: Record<string, unknown> = {
    repeatMinItems: data.minItems,
    repeatMaxItems: data.maxItems,
    repeatAddLabel: data.addLabel === "" ? null : data.addLabel,
    repeatItemLabel: data.itemLabel === "" ? null : data.itemLabel,
    repeatTotalFieldKey: totalKey === "" ? null : totalKey,
    repeatTotalLabel: totalKey === "" || data.totalLabel === "" ? null : data.totalLabel,
    repeatTotalSuffix: totalKey === "" || data.totalSuffix === "" ? null : data.totalSuffix,
    repeatTotalTarget: totalKey === "" ? null : data.totalTarget,
  };
  await scoped.$transaction(async (tx) => {
    await updateUnchangedQuestion(tx, field, { label: data.title, validation: toInputJson(mergeFieldValidation(field.validation, patch)) });
    await writeAudit(tx, ctx, {
      action: "FORM_FIELD_UPDATED",
      resource: "forms",
      resourceId: form.id,
      summary: "Updated a repeating section on " + form.title,
    });
  });
}
