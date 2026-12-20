import type { FieldChoice } from "@/lib/forms/options/field-choice";
import type { OptionDraft } from "./option-draft";
import { toOptionDraft } from "./to-option-draft";

// The editor's rows from the stored options. origin is the index, so a reworded row keeps its stored value on save.
export function toOptionDrafts(options: readonly FieldChoice[]): OptionDraft[] {
  return options.map((option, index) => toOptionDraft(option, index));
}
