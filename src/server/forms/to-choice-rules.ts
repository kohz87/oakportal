import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { toChoiceSettings } from "@/server/forms/public/to-choice-settings";
import type { ChoiceRules } from "./answer-types";

// What a choice question is checked against: its options, the minimum number of ticks and whether a dropdown takes the person's own text.
export function toChoiceRules(options: ChoiceRules["options"], validation: unknown): ChoiceRules {
  const settings = toChoiceSettings(readFieldValidation(validation));
  return { options, minSelected: settings.minSelected, allowCustom: settings.allowCustom };
}
