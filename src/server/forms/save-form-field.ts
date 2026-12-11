import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertConditionOrder } from "./assert-condition-order";
import { assertImportedRuleKept } from "./rules/assert-imported-rule-kept";
import { isImportedRule } from "./rules/is-imported-rule";
import { choiceCountMessage } from "./choice-count-message";
import { readFieldOptions } from "./field-options";
import { loadFieldOrThrow } from "./load-field-or-throw";
import { loadFormOrThrow } from "./load-form-or-throw";
import { parseFieldCondition } from "./parse-field-condition";
import { readPresetOptions } from "./read-preset-options";
import { saveFormFieldSchema } from "./schemas";
import { toFieldOptionsJson } from "./to-field-options-json";
import { toJsonOrDbNull } from "./to-json-or-db-null";
import type { MappingTarget } from "./mapping-targets";

// Saves the whole question panel as one change: wording, requirement, choices, condition, record mapping and option list.
// Every rule is checked before anything is written and the write is one update, so a refused save leaves the question as it
// was. A chosen option list replaces the typed choices. The stored options are written only when the person changed the
// choices, mapping or list, so options this panel cannot show (an imported list) survive every other edit.
export async function saveFormField(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(saveFormFieldSchema, input);
  await requirePermission(ctx, "forms", "update");
  const form = await loadFormOrThrow(ctx, data.formId);
  const field = await loadFieldOrThrow(ctx, form.id, data.fieldId);
  const scoped = getScopedDb(ctx);
  const current = readFieldOptions(field.options);
  assertImportedRuleKept(field.condition, data.condition, data.replaceRule);
  const replacesRule = data.condition !== undefined && isImportedRule(field.condition);

  if (data.condition !== undefined) {
    const rows = await scoped.formField.findMany({ where: { formId: form.id }, select: { id: true, key: true, position: true, condition: true } });
    assertConditionOrder(rows.map((row) => ({ key: row.key, position: row.position, condition: row.id === field.id ? data.condition ?? null : parseFieldCondition(row.condition) })));
  }

  const choicesChanged = data.choices !== undefined && JSON.stringify(data.choices) !== JSON.stringify(current.choices);
  const listChanged = data.presetId !== undefined && (data.presetId !== null || current.presetId !== null);
  const mappingChanged = data.mapTo !== undefined && data.mapTo !== current.mapTo;
  const optionsChanged = choicesChanged || listChanged || mappingChanged;
  // An imported list is a bare array; a mapping has nowhere to go beside it, so saving one alone would drop the list.
  if (mappingChanged && !choicesChanged && !data.presetId && Array.isArray(field.options) && field.options.length > 0) {
    const message = "This question has imported choices that a record mapping would erase, so it cannot be mapped yet.";
    throw new ValidationError(message, { mapTo: [message] });
  }

  let choices = data.choices ?? current.choices;
  let presetId = data.presetId === undefined ? current.presetId : data.presetId;
  if (data.presetId) {
    const preset = await scoped.formOptionPreset.findFirst({ where: { id: data.presetId } });
    if (!preset) throw new NotFoundError("That list was not found.");
    choices = readPresetOptions(preset.options);
    presetId = preset.id;
  }
  const choiceProblem = !choicesChanged && !data.presetId ? null : choiceCountMessage(field.type, choices);
  if (choiceProblem) throw new ValidationError(choiceProblem, { choices: [choiceProblem] });

  const mapTo = (data.mapTo === undefined ? current.mapTo : data.mapTo) as MappingTarget | null;
  if (data.mapTo !== undefined && mapTo) {
    if (mapTo === "contact.idNumber" && field.type !== "SHORT_TEXT") {
      throw new ValidationError("Only a short text question can hold an ID number.", { mapTo: ["Choose a short text question."] });
    }
    const siblings = await scoped.formField.findMany({ where: { formId: form.id, NOT: { id: field.id } }, select: { options: true } });
    if (siblings.some((sibling) => readFieldOptions(sibling.options).mapTo === mapTo)) throw new ConflictError("Another question already maps to this field.");
  }

  return scoped.$transaction(async (tx) => {
    const updated = await tx.formField.update({
      where: { id: field.id },
      data: {
        label: data.label,
        isRequired: data.isRequired,
        options: optionsChanged ? toFieldOptionsJson({ choices, mapTo, presetId }) : undefined,
        condition: data.condition === undefined ? undefined : toJsonOrDbNull(data.condition),
      },
    });
    await writeAudit(tx, ctx, { action: "FORM_FIELD_UPDATED", resource: "forms", resourceId: form.id, summary: (replacesRule ? "Replaced the imported show or hide rule on a question on " : "Updated a question on ") + form.title });
    return updated;
  });
}
