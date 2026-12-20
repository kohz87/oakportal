import { entryFieldKey } from "@/server/forms/repeat/entry-field-key";
import { readEntryValue } from "@/server/forms/repeat/read-entry-value";
import { pruneHiddenAnswers, type RuleField } from "../rules/prune-hidden-answers";

// The entry keys ("key#n") of the questions a rule hides, entry by entry: the same pass the server runs (pruneEntryAnswers),
// written over plain fields so the browser needs no whole section.
export function hiddenEntryKeys(fields: readonly RuleField[], answers: Record<string, unknown>, entries: number): Set<string> {
  const hidden = new Set<string>();
  for (let entry = 0; entry < entries; entry++) {
    const context: Record<string, unknown> = { ...answers };
    for (const field of fields) context[field.key] = readEntryValue(field.type, answers[field.key], entry);
    for (const key of pruneHiddenAnswers(fields, context).hidden) hidden.add(entryFieldKey(key, entry));
  }
  return hidden;
}
