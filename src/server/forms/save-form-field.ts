import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertChoicesMappable } from "./assert-choices-mappable";
import { assertConditionOrder } from "./assert-condition-order";
import { resolveConditionValue } from "./rules/resolve-condition-value";
import { assertImportedRuleKept } from "./rules/assert-imported-rule-kept";
import { isImportedRule } from "./rules/is-imported-rule";
import { choiceCountMessage } from "./choice-count-message";
import { choiceEditorLabel } from "./choice-editor-label";
import { readFieldOptions } from "./field-options";
import { loadFieldOrThrow } from "./load-field-or-throw";
import { loadFormOrThrow } from "./load-form-or-throw";
import { mergeEditedChoices } from "./merge-edited-choices";
import { parseFieldCondition } from "./parse-field-condition";
import { readPresetOptions } from "./read-preset-options";
import { readStoredChoices } from "./read-stored-choices";
import { readStoredList } from "./read-stored-list";
import { saveFormFieldSchema } from "./schemas";
import { toFieldOptionsJson } from "./to-field-options-json";
import { toInputJson } from "./to-input-json";
import { toJsonOrDbNull } from "./to-json-or-db-null";
import type { MappingTarget } from "./mapping-targets";

// Saves the whole question panel as one change: wording, requirement, choices, condition, record mapping and option list.
// Every rule is checked before anything is written and the write is one update, so a refused save leaves the question as it
// was. A chosen option list replaces the typed choices. The stored options are written only when the person changed the
// choices, mapping or list, and a choice left as it was keeps its stored entry (value, wording, flags).
export async function saveFormField(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(saveFormFieldSchema, input);
  await requirePermission(ctx, "forms", "update");
  const form = await loadFormOrThrow(ctx, data.formId);
  const field = await loadFieldOrThrow(ctx, form.id, data.fieldId);
  const scoped = getScopedDb(ctx);
  const current = readFieldOptions(field.options);
  assertImportedRuleKept(field.condition, data.condition, data.replaceRule);
  const replacesRule = data.condition !== undefined && isImportedRule(field.condition);

  let condition = data.condition;
  if (condition !== undefined) {
    const rows = await scoped.formField.findMany({ where: { formId: form.id }, select: { id: true, key: true, position: true, condition: true, options: true, type: true } });
    // The rule keeps the choice's stored value, which is what a client's answer is compared with, not its wording.
    const controller = condition ? rows.find((row) => row.key === condition?.fieldKey) : undefined;
    if (condition && controller) condition = { ...condition, equals: resolveConditionValue(controller, condition.equals) };
    assertConditionOrder(rows.map((row) => ({ key: row.key, position: row.position, condition: row.id === field.id ? condition ?? null : parseFieldCondition(row.condition) })));
  }

  const shownChoices = current.entries.map((entry) => choiceEditorLabel(entry.label));
  const choicesChanged = data.choices !== undefined && JSON.stringify(data.choices) !== JSON.stringify(shownChoices);
  const listChanged = data.presetId !== undefined && (data.presetId !== null || current.presetId !== null);
  const mappingChanged = data.mapTo !== undefined && data.mapTo !== current.mapTo;
  const optionsChanged = choicesChanged || listChanged || mappingChanged;
  let stored: unknown[] = choicesChanged ? mergeEditedChoices(data.choices ?? [], current.entries) : readStoredList(field.options);
  let presetId = data.presetId === undefined ? current.presetId : data.presetId;
  if (data.presetId) {
    const preset = await scoped.formOptionPreset.findFirst({ where: { id: data.presetId } });
    if (!preset) throw new NotFoundError("That list was not found.");
    stored = readPresetOptions(preset.options);
    presetId = preset.id;
  }
  // An imported declaration is one tick box: rewording it, still as one choice, is allowed.
  const rewordsOnlyChoice = !data.presetId && current.entries.length === 1 && stored.length === 1;
  const choiceProblem = (!choicesChanged && !data.presetId) || rewordsOnlyChoice ? null : choiceCountMessage(field.type, readStoredChoices(stored).map((choice) => choice.label));
  if (choiceProblem) throw new ValidationError(choiceProblem, { choices: [choiceProblem] });

  const mapTo = (data.mapTo === undefined ? current.mapTo : data.mapTo) as MappingTarget | null;
  if (optionsChanged && mapTo) assertChoicesMappable(readStoredChoices(stored));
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
        options: !optionsChanged ? undefined : Array.isArray(field.options) && !mapTo && !presetId ? toInputJson(stored) : toFieldOptionsJson({ stored, mapTo, presetId }),
        condition: condition === undefined ? undefined : toJsonOrDbNull(condition),
      },
    });
    await writeAudit(tx, ctx, { action: "FORM_FIELD_UPDATED", resource: "forms", resourceId: form.id, summary: (replacesRule ? "Replaced the imported show or hide rule on a question on " : "Updated a question on ") + form.title });
    return updated;
  });
}
