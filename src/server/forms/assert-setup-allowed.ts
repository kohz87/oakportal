import type { FormField } from "@/generated/prisma/client";
import type { FormFieldType } from "@/generated/prisma/enums";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { assertFieldKeyChange } from "./assert-field-key-change";
import { assertFieldTypeChange } from "./assert-field-type-change";
import { readOptionsColumn } from "./read-options-column";

// Checks a new answer key and a new type against the form: a key may not be taken, and neither may change once answers are
// stored. Reads only what the caller already loaded.
export function assertSetupAllowed(input: {
  field: Pick<FormField, "key" | "type" | "inputType" | "options">;
  newKey?: string;
  newType?: FormFieldType;
  otherKeys: readonly string[];
  hasAnswers: boolean;
}): void {
  const { field } = input;
  if (input.newKey !== undefined) {
    assertFieldKeyChange({ current: field.key, next: input.newKey, takenKeys: input.otherKeys, hasAnswers: input.hasAnswers });
  }
  if (input.newType !== undefined) {
    const preselectedCount = readFieldOptions(field.options).filter((choice) => choice.defaultSelected || choice.requiredSelected).length;
    assertFieldTypeChange({
      to: input.newType,
      type: field.type,
      inputType: field.inputType,
      hasAnswers: input.hasAnswers,
      preselectedCount,
      mapped: readOptionsColumn(field.options).mapTo !== null,
    });
  }
}
