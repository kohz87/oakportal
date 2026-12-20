import { readChoiceAnswer } from "../choices/read-choice-answer";
import type { PublicFormField } from "./public-form-view";

const MAX_KEPT_CHARACTERS = 20_000;

// The part of a wrong choice answer worth keeping on the draft, so a failed submit does not lose the person's ticks: the picks
// that are real options (their Other text and nested picks with them). A dropdown that takes the person's own text keeps it as typed.
// Undefined when nothing is worth keeping. The kept value is the posted one, not a rewrite.
export function keptChoiceAnswer(field: PublicFormField, value: unknown): unknown {
  const known = (picked: unknown): boolean => {
    const entries = readChoiceAnswer(picked);
    if (entries.length !== 1) return false;
    if (field.type === "DROPDOWN" && field.choice?.allowCustom) return true;
    return field.options.some((option) => option.value === entries[0].value);
  };
  const kept = Array.isArray(value) ? value.filter(known) : known(value) ? value : undefined;
  if (kept === undefined || (Array.isArray(kept) && kept.length === 0)) return undefined;
  return JSON.stringify(kept).length <= MAX_KEPT_CHARACTERS ? kept : undefined;
}
