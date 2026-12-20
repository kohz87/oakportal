import type { FieldChoice } from "@/lib/forms/options/field-choice";
import { toPublicOption, type PublicChoiceOption } from "./to-public-option";

// Maps the typed options of a question to what the browser gets, with nested choices mapped one level.
export function toPublicOptions(options: readonly FieldChoice[]): PublicChoiceOption[] {
  return options.map((option) => toPublicOption(option, option.childOptions.map((child) => toPublicOption(child))));
}
