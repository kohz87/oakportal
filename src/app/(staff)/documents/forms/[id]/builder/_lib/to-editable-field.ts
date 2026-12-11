import type { FormField } from "@/generated/prisma/client";
import { readFieldOptions } from "@/server/forms/field-options";
import { hasUnsupportedCondition } from "@/server/forms/has-unsupported-condition";
import { parseFieldCondition } from "@/server/forms/parse-field-condition";
import { describeFieldRule } from "@/server/forms/rules/describe-field-rule";
import { isImportedRule } from "@/server/forms/rules/is-imported-rule";
import type { EditableField } from "./editable-field";

// The builder's view of one question: its options and rule read out of their Json columns. questions is every question of
// the form, which a rule may point at.
export function toEditableField(field: FormField, questions: readonly FormField[]): EditableField {
  const options = readFieldOptions(field.options);
  const hasImportedRule = isImportedRule(field.condition);
  return {
    id: field.id,
    key: field.key,
    label: field.label,
    type: field.type,
    isRequired: field.isRequired,
    choices: options.choices,
    mapTo: options.mapTo,
    presetId: options.presetId,
    condition: parseFieldCondition(field.condition),
    inputType: field.inputType,
    conditionUnsupported: hasUnsupportedCondition(field.condition, new Set(questions.map((question) => question.key))),
    hasImportedRule,
    ruleSummary: hasImportedRule ? describeFieldRule(field.condition, questions) : null,
  };
}
