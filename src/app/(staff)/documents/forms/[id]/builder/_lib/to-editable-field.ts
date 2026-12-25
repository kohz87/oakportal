import type { FormField } from "@/generated/prisma/client";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { choiceEditorLabel } from "@/server/forms/choice-editor-label";
import { classifyFieldOptions } from "@/server/forms/classify-field-options";
import { questionVersion } from "@/server/forms/question-version";
import { readOptionsColumn } from "@/server/forms/read-options-column";
import { isIdNumberField } from "@/server/forms/is-id-number-field";
import { hasUnsupportedCondition } from "@/server/forms/has-unsupported-condition";
import { parseFieldCondition } from "@/server/forms/parse-field-condition";
import { describeFieldRule } from "@/server/forms/rules/describe-field-rule";
import { isUneditableRule } from "@/server/forms/rules/is-uneditable-rule";
import { classifyFieldRule } from "@/server/forms/rules/classify-field-rule";
import { readLayoutWidth } from "@/server/forms/layout-width";
import { isPageBoundary } from "@/server/forms/is-page-boundary";
import { listFieldOptionProblems } from "@/server/forms/list-field-option-problems";
import { optionProblemText } from "@/server/forms/option-problem-text";
import { CHOICE_TYPES } from "../../../_lib/field-type-label";
import type { EditableField } from "./editable-field";
import { readFieldSetup } from "./read-field-setup";
import { ruleSourceChoices } from "./rule-source-choices";
import { toOptionDrafts } from "./to-option-drafts";
import { toChoiceSettings } from "@/server/forms/public/to-choice-settings";
import { sectionTitleOf } from "./section-title-of";
import { toRepeatEditable } from "./to-repeat-editable";

// The builder's view of one question: its options, rule and setup read out of their Json columns. questions is every question of
// the form, which a rule may point at; summaryKeys are the answer keys shown in the responses list; resolved is the question
// with the choices of the list it is linked to (the builder keeps the raw link).
export function toEditableField(field: FormField, questions: readonly FormField[], summaryKeys: ReadonlySet<string> = new Set(), resolved: FormField = field): EditableField {
  const options = readOptionsColumn(field.options);
  const ruleUneditable = isUneditableRule(field.condition);
  const hasRule = classifyFieldRule(field.condition) !== "none";
  const repeat = toRepeatEditable(field, questions);
  return {
    id: field.id,
    version: questionVersion(field),
    key: field.key,
    label: field.label,
    type: field.type,
    isRequired: field.isRequired,
    isIdNumber: isIdNumberField(field),
    choices: options.entries.map((entry) => choiceEditorLabel(entry.label)),
    preselectedChoices: options.entries.filter((entry) => entry.defaultSelected && !entry.requiredSelected).map((entry) => choiceEditorLabel(entry.label)),
    lockedChoices: options.entries.filter((entry) => entry.requiredSelected).map((entry) => choiceEditorLabel(entry.label)),
    ruleChoices: ruleSourceChoices(resolved),
    optionDrafts: toOptionDrafts(options.entries),
    choiceSettings: toChoiceSettings(readFieldValidation(field.validation)),
    linkedPresetId: field.optionPresetId,
    copiedPresetId: field.optionPresetId === null ? options.presetId : null,
    optionProblems: listFieldOptionProblems(resolved).map((problem) => optionProblemText(problem)),
    noChoices: CHOICE_TYPES.includes(field.type) && field.optionPresetId === null && ["no_choices", "unreadable"].includes(classifyFieldOptions(field)),
    rewordKeepsValue: options.entries.length > 0 && options.entries.every((entry) => typeof entry.stored === "object"),
    mapTo: options.mapTo,
    presetId: field.optionPresetId ?? options.presetId,
    condition: parseFieldCondition(field.condition),
    inputType: field.inputType,
    layoutWidth: readLayoutWidth(field.layoutWidth),
    breakBefore: readFieldValidation(field.validation).layoutBreakBefore,
    isPageBreak: isPageBoundary(field),
    rules: readFieldValidation(field.validation),
    conditionUnsupported: hasUnsupportedCondition(field.condition, new Set(questions.map((question) => question.key))),
    conditionRaw: field.condition,
    ruleUneditable,
    setup: readFieldSetup(field, summaryKeys),
    ruleSummary: hasRule ? describeFieldRule(field.condition, questions) : null,
    ...(repeat ? { repeat } : {}),
    sectionTitle: sectionTitleOf(field, questions),
  };
}
