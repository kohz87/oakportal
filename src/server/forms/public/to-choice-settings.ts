import type { FieldValidation } from "@/lib/forms/validation/field-validation";

export interface PublicChoiceSettings {
  layout: "list" | "buttons" | "row";
  inlineRight: boolean;
  minSelected: number | null;
  allowCustom: boolean;
}

// The layout and rules a choice question shows. Chips read as buttons, row is "Side by side"; a minimum is only used when it is a whole number of 1 or more.
export function toChoiceSettings(validation: FieldValidation): PublicChoiceSettings {
  const minimum = validation.minSelectedOptions;
  return {
    layout: validation.choiceLayout === "chips" ? "buttons" : validation.choiceLayout,
    inlineRight: validation.choiceInlineRight === true,
    minSelected: Number.isInteger(minimum) && (minimum ?? 0) >= 1 ? minimum : null,
    allowCustom: validation.allowCustomOption === true,
  };
}
