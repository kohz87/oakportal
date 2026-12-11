import type { FormField } from "@/generated/prisma/client";
import type { AnswerField } from "./answer-types";
import { readFieldOptions } from "./field-options";
import { isAnswerRequired } from "./is-answer-required";
import { isIdNumberField } from "./is-id-number-field";
import { parseFieldCondition } from "./parse-field-condition";

// The validator's view of each form field, in position order.
export function toAnswerFields(fields: readonly FormField[]): AnswerField[] {
  return fields.map((field) => {
    const options = readFieldOptions(field.options);
    return {
      key: field.key,
      type: field.type,
      label: field.label,
      isRequired: isAnswerRequired(field),
      isReadOnly: field.isReadOnly,
      choices: options.choices,
      mapTo: options.mapTo,
      isIdNumber: isIdNumberField(field),
      condition: parseFieldCondition(field.condition),
    };
  });
}
