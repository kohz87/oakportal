import type { FormField } from "@/generated/prisma/client";
import { choiceEditorLabel } from "@/server/forms/choice-editor-label";
import { classifyFieldOptions } from "@/server/forms/classify-field-options";
import { readFieldOptions } from "@/server/forms/field-options";
import { hasUnsupportedCondition } from "@/server/forms/has-unsupported-condition";
import { parseFieldCondition } from "@/server/forms/parse-field-condition";
import { describeFieldRule } from "@/server/forms/rules/describe-field-rule";
import { isImportedRule } from "@/server/forms/rules/is-imported-rule";
import { listFieldOptionProblems } from "@/server/forms/list-field-option-problems";
import { optionProblemText } from "@/server/forms/option-problem-text";
import { CHOICE_TYPES } from "../../../_lib/field-type-label";
import type { EditableField } from "./editable-field";
import { ruleSourceChoices } from "./rule-source-choices";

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
    choices: options.entries.map((entry) => choiceEditorLabel(entry.label)),
    preselectedChoices: options.entries.filter((entry) => entry.defaultSelected && !entry.requiredSelected).map((entry) => choiceEditorLabel(entry.label)),
    lockedChoices: options.entries.filter((entry) => entry.requiredSelected).map((entry) => choiceEditorLabel(entry.label)),
    ruleChoices: ruleSourceChoices(field),
    optionProblems: listFieldOptionProblems(field).map((problem) => optionProblemText(problem)),
    noChoices: CHOICE_TYPES.includes(field.type) && ["no_choices", "unreadable"].includes(classifyFieldOptions(field)),
    rewordKeepsValue: options.entries.length > 0 && options.entries.every((entry) => typeof entry.stored === "object"),
    mapTo: options.mapTo,
    presetId: options.presetId,
    condition: parseFieldCondition(field.condition),
    inputType: field.inputType,
    conditionUnsupported: hasUnsupportedCondition(field.condition, new Set(questions.map((question) => question.key))),
    hasImportedRule,
    ruleSummary: hasImportedRule ? describeFieldRule(field.condition, questions) : null,
  };
}
