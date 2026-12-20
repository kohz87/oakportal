import type { FieldChoice } from "@/lib/forms/options/field-choice";

// The option whose label (not value) is the typed text, ignoring the spaces at either end. Null when none.
export function matchChoiceLabel(options: readonly FieldChoice[], text: string): FieldChoice | null {
  const wanted = text.trim();
  if (wanted === "") return null;
  return options.find((option) => option.label.trim() === wanted) ?? null;
}
