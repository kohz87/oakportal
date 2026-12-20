import type { FormFieldType } from "@/generated/prisma/enums";
import { ValidationError } from "@/lib/errors";
import { compatibleFieldTypes, type CompatibleFieldTypesInput } from "./compatible-field-types";

// The types a question that fills a record field (mapping) may hold.
const MAPPABLE_TYPES: readonly FormFieldType[] = ["SINGLE_CHOICE", "DROPDOWN", "SHORT_TEXT"];

// Refuses a type change the stored answers cannot follow, and a mapped question moving to a type that cannot be mapped.
export function assertFieldTypeChange(input: CompatibleFieldTypesInput & { to: FormFieldType; mapped: boolean }): void {
  const message = "This question cannot change to that type.";
  if (!compatibleFieldTypes(input).includes(input.to)) {
    const reason = input.hasAnswers ? "Earlier answers were stored in a different shape." : "The answers this question has cannot be kept in that type.";
    throw new ValidationError(message, { type: [reason] });
  }
  if (input.mapped && !MAPPABLE_TYPES.includes(input.to)) {
    throw new ValidationError(message, { type: ["A question that fills a record field can only change to single choice, dropdown or short text."] });
  }
}
