import type { FieldChoice } from "./field-spec";

// Choices as a template and a document store them: plain text where what a person reads is the value itself, else both (parseFieldChoices reads
// them back).
export function storeFieldChoices(choices: readonly FieldChoice[]): (string | FieldChoice)[] {
  return choices.map(({ value, label }) => (label === value ? value : { value, label }));
}
