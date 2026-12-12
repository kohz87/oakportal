import { writeAudit } from "@/lib/audit/write-audit";
import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { choiceCountMessage } from "./choice-count-message";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertConditionOrder } from "./assert-condition-order";
import { resolveConditionValue } from "./rules/resolve-condition-value";
import { assertChoicesMappable } from "./assert-choices-mappable";
import { readStoredChoices } from "./read-stored-choices";
import { assertImportedRuleKept } from "./rules/assert-imported-rule-kept";
import { isImportedRule } from "./rules/is-imported-rule";
import { parseFieldCondition } from "./parse-field-condition";
import { toJsonOrDbNull } from "./to-json-or-db-null";
import { requirePermission } from "@/lib/permissions/require-permission";
import { choiceEditorLabel } from "./choice-editor-label";
import { readFieldOptions } from "./field-options";
import { mergeEditedChoices } from "./merge-edited-choices";
import { toInputJson } from "./to-input-json";
import { toFieldOptionsJson } from "./to-field-options-json";
import { loadFieldOrThrow } from "./load-field-or-throw";
import { loadFormOrThrow } from "./load-form-or-throw";
import { updateFormFieldSchema } from "./schemas";

// Edits a question's wording, help, rules and choices. Its mapping is changed separately (set-field-mapping).
export async function updateFormField(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(updateFormFieldSchema, input);
  await requirePermission(ctx, "forms", "update");
  const form = await loadFormOrThrow(ctx, data.formId);
  const field = await loadFieldOrThrow(ctx, form.id, data.fieldId);
  assertImportedRuleKept(field.condition, data.condition, data.replaceRule);
  const replacesRule = data.condition !== undefined && isImportedRule(field.condition);
  let condition = data.condition;
  if (condition !== undefined) {
    const rows = await getScopedDb(ctx).formField.findMany({ where: { formId: form.id }, select: { id: true, key: true, position: true, condition: true, options: true, type: true } });
    // The rule keeps the choice's stored value, which is what a client's answer is compared with, not its wording.
    const controller = condition ? rows.find((row) => row.key === condition?.fieldKey) : undefined;
    if (condition && controller) condition = { ...condition, equals: resolveConditionValue(controller, condition.equals) };
    assertConditionOrder(
      rows.map((row) => ({
        key: row.key,
        position: row.position,
        condition: row.id === field.id ? condition ?? null : parseFieldCondition(row.condition),
      })),
    );
  }
  const current = readFieldOptions(field.options);
  const choicesChanged = data.choices !== undefined && JSON.stringify(data.choices) !== JSON.stringify(current.entries.map((entry) => choiceEditorLabel(entry.label)));
  let options: Prisma.InputJsonValue | undefined;
  if (data.choices !== undefined && choicesChanged) {
    const stored = mergeEditedChoices(data.choices, current.entries);
    // An imported declaration is one tick box: rewording it, still as one choice, is allowed.
    const rewordsOnlyChoice = current.entries.length === 1 && stored.length === 1;
    const choiceProblem = rewordsOnlyChoice ? null : choiceCountMessage(field.type, data.choices);
    if (choiceProblem) throw new ValidationError(choiceProblem, { choices: [choiceProblem] });
    if (current.mapTo) assertChoicesMappable(readStoredChoices(stored));
    const bare = Array.isArray(field.options) && !current.mapTo && !current.presetId;
    options = bare ? toInputJson(stored) : toFieldOptionsJson({ stored, mapTo: current.mapTo, presetId: current.presetId });
  }
  return getScopedDb(ctx).$transaction(async (tx) => {
    const updated = await tx.formField.update({
      where: { id: field.id },
      data: {
        label: data.label,
        helpText: data.helpText,
        placeholder: data.placeholder,
        isRequired: data.isRequired,
        hideLabel: data.hideLabel,
        layoutWidth: data.layoutWidth,
        options,
        condition: condition === undefined ? undefined : toJsonOrDbNull(condition),
      },
    });
    await writeAudit(tx, ctx, {
      action: "FORM_FIELD_UPDATED",
      resource: "forms",
      resourceId: form.id,
      summary: (replacesRule ? "Replaced the imported show or hide rule on a question on " : "Updated a question on ") + form.title,
    });
    return updated;
  });
}
