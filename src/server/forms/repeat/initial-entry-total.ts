import { entryFieldKey } from "./entry-field-key";
import { pruneEntryAnswers } from "./prune-entry-answers";
import { readEntryValue } from "./read-entry-value";
import type { RepeatSection, SectionField } from "./repeat-types";
import { sumEntryTotal } from "./sum-entry-total";

// The running total as the server draws it: the total question summed over the entries its rules do not hide. The page shows
// this with no script, and the browser recomputes it when a person types.
export function initialEntryTotal(section: RepeatSection<SectionField>, answers: Record<string, unknown>, count: number): string {
  const total = section.settings.total;
  if (!total) return "0";
  const { hidden } = pruneEntryAnswers(section, answers, count);
  const values = Array.from({ length: count }, (_, entry) =>
    hidden.has(entryFieldKey(total.fieldKey, entry)) ? null : readEntryValue("SHORT_TEXT", answers[total.fieldKey], entry),
  );
  return sumEntryTotal(values, total.target).total;
}
