// Sets today as the answer of every date question that always defaults to today (read-only ones too), whatever was posted.
// Returns a new object; the answers passed in are not changed. A question with only "defaults to today" is left alone.
// Inside a repeating section the answer is one slot per entry, so every entry gets today (a section with no entries, none).
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { readInputType } from "@/lib/forms/input-type";
import type { PublicFormField } from "./public-form-view";
import { sectionEntryCounts } from "./section-entry-counts";

export function applyAlwaysToday(fields: readonly PublicFormField[], answers: Record<string, unknown>, today: string): Record<string, unknown> {
  const next: Record<string, unknown> = { ...answers };
  const entriesOf = sectionEntryCounts(fields, answers);
  for (const field of fields) {
    if (field.type !== "SHORT_TEXT") continue;
    if (readInputType(field.inputType) !== "date") continue;
    if (readFieldValidation(field.validation).alwaysDefaultToday !== true) continue;
    const entries = entriesOf.get(field.key);
    // A fresh page has no slots yet: a plain value is the first entry's.
    next[field.key] = entries === undefined || entries === null ? today : Array.from({ length: entries }, () => today);
  }
  return next;
}
