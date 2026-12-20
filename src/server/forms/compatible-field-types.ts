import type { FormFieldType } from "@/generated/prisma/enums";

export interface CompatibleFieldTypesInput {
  type: FormFieldType;
  inputType: string | null;
  hasAnswers: boolean;
  preselectedCount: number;
}

// The types a question may change to. The current type always comes first. Text swaps only when it is plain text. Single
// and dropdown choice swap freely; multiple choice joins them only while no answers are stored, and a move back to a single
// or dropdown choice needs at most one preselected option.
export function compatibleFieldTypes(input: CompatibleFieldTypesInput): FormFieldType[] {
  const { type, inputType, hasAnswers, preselectedCount } = input;
  const types: FormFieldType[] = [type];
  const add = (next: FormFieldType) => {
    if (!types.includes(next)) types.push(next);
  };
  if (type === "SHORT_TEXT" || type === "LONG_TEXT") {
    if (inputType === null || inputType === "text") add(type === "SHORT_TEXT" ? "LONG_TEXT" : "SHORT_TEXT");
  } else if (type === "SINGLE_CHOICE" || type === "DROPDOWN") {
    add(type === "SINGLE_CHOICE" ? "DROPDOWN" : "SINGLE_CHOICE");
    if (!hasAnswers) add("MULTIPLE_CHOICE");
  } else if (type === "MULTIPLE_CHOICE" && !hasAnswers && preselectedCount <= 1) {
    add("SINGLE_CHOICE");
    add("DROPDOWN");
  }
  return types;
}
