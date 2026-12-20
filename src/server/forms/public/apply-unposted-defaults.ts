// Gives every hidden or read-only question that has no answer its default value (a read-only date that defaults to today gets
// today). The person cannot type either kind, so the default is applied here, on the server, when the response is submitted.
// Returns a new object.
import { fieldDefaultAnswer } from "@/lib/forms/checks/field-default-answer";
import { isBlankAnswer } from "@/server/forms/is-blank-answer";
import { sectionEntryCounts } from "./section-entry-counts";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";

// The part of a question this needs (a public form question or the validator's view of one).
export interface DefaultableField {
  key: string;
  type: string;
  inputType?: string | null;
  isReadOnly?: boolean;
  validation?: FieldValidation;
  options?: readonly { value: string }[];
  choices?: readonly string[];
}

// Inside a repeating section the answer is one slot per entry: every blank slot gets the default (a section with no list yet has one entry).
export function applyUnpostedDefaults(fields: readonly DefaultableField[], answers: Record<string, unknown>, today: string): Record<string, unknown> {
  const next: Record<string, unknown> = { ...answers };
  const entries = sectionEntryCounts(fields, answers);
  for (const field of fields) {
    if ((field.type !== "HIDDEN" && !field.isReadOnly) || field.type === "FILE_UPLOAD") continue;
    const inSection = entries.has(field.key);
    // A saved list one slot short (an entry added since the last save, which never posts a read-only answer) is padded to the entries it has.
    const raw = next[field.key];
    const held = inSection && Array.isArray(raw) ? Array.from({ length: Math.max(raw.length, entries.get(field.key) ?? 0) }, (_, entry) => raw[entry] ?? "") : raw;
    if (Array.isArray(held) && inSection ? !held.some(isBlankAnswer) : !isBlankAnswer(held)) continue;
    const value = fieldDefaultAnswer({ type: field.type, inputType: field.inputType, rules: field.validation, choices: field.choices ?? field.options?.map((option) => option.value) ?? [] }, today);
    if (value === null) continue;
    if (!inSection) next[field.key] = value;
    else if (Array.isArray(held)) next[field.key] = held.map((slot) => (isBlankAnswer(slot) ? value : slot));
    else next[field.key] = Array.from({ length: entries.get(field.key) ?? 1 }, () => value);
  }
  return next;
}
