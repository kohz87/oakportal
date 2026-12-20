import { entryFieldKey } from "@/server/forms/repeat/entry-field-key";
import { answerInputName } from "./answer-input-name";
import type { RuleControl } from "./read-rule-answers";

// The answers of a question that lives inside a repeating section, one per entry (the same list the server judges a rule on).
// Null when the page has no per-entry control for it.
export function readEntryRuleAnswers(
  controls: readonly RuleControl[],
  field: { key: string; type: string },
  readOne: (entryField: { key: string; type: string }) => unknown,
): unknown[] | null {
  const prefix = answerInputName(field.key) + "#";
  let count = 0;
  for (const control of controls) {
    if (!control.name.startsWith(prefix)) continue;
    const entry = parseInt(control.name.slice(prefix.length), 10);
    if (Number.isFinite(entry)) count = Math.max(count, entry + 1);
  }
  if (count === 0) return null;
  return Array.from({ length: count }, (_, entry) => {
    const value = readOne({ key: entryFieldKey(field.key, entry), type: field.type });
    return value === undefined ? "" : value;
  });
}
