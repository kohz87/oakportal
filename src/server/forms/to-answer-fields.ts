import type { FormField } from "@/generated/prisma/client";
import type { AnswerField } from "./answer-types";
import { toChoiceRules } from "./to-choice-rules";
import { readOptionsColumn } from "@/server/forms/read-options-column";
import { isAnswerRequired } from "./is-answer-required";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { isIdNumberField } from "./is-id-number-field";

const CHOICE_TYPES: readonly string[] = ["SINGLE_CHOICE", "MULTIPLE_CHOICE", "DROPDOWN"];

// The validator's view of each form field, in position order.
export function toAnswerFields(fields: readonly FormField[]): AnswerField[] {
  return fields.map((field) => {
    const options = readOptionsColumn(field.options);
    return {
      key: field.key,
      type: field.type,
      label: field.label,
      isRequired: isAnswerRequired(field),
      isReadOnly: field.isReadOnly,
      choices: options.choices,
      mapTo: options.mapTo,
      isIdNumber: isIdNumberField(field),
      condition: field.condition,
      inputType: field.inputType,
      validation: readFieldValidation(field.validation),
      ...(CHOICE_TYPES.includes(field.type) ? { choiceRules: toChoiceRules(options.entries, field.validation) } : {}),
    };
  });
}
