import { blankHiddenEntries } from "@/server/forms/repeat/blank-hidden-entries";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { evaluateFieldRule } from "./evaluate-field-rule";

export interface RuleField {
  key: string;
  type: string;
  inputType?: string | null;
  condition?: unknown;
  /** Dropdown choices, so the browser can read a typed wording as its stored value. */
  dropdownChoices?: readonly { value: string; label: string }[];
}

// Removes the answers of questions that are hidden by their rules, repeating until nothing changes (a rule can hang off
// an answer that was just removed). Returns a copy, never the input, plus the keys that are hidden. Follows Oakcloud's
// pruneHiddenConditionalAnswers: a section whose start is hidden hides everything up to its end, and an end's rule is ignored.
// The questions inside a shown section are not judged here: each entry has its own answers, so pruneEntryAnswers judges them
// entry by entry (a rule on a question in a section must never be read against the whole list of entries).
export function pruneHiddenAnswers<T extends Record<string, unknown>>(
  fields: readonly RuleField[],
  answers: T,
): { answers: Record<string, unknown>; hidden: Set<string> } {
  const sections = readRepeatSections(fields);
  const sectionAt = new Map(sections.map((section) => [section.startIndex, section]));
  const isRepeatEnd = (field: RuleField) => field.type === "PAGE_BREAK" && field.inputType === "repeat_end";
  const data: Record<string, unknown> = { ...answers };
  let hidden = new Set<string>();

  for (let pass = 0; pass < fields.length + 1; pass += 1) {
    hidden = new Set<string>();
    let changed = false;
    // Rules outside a section read each entry's answer only where that entry shows the question.
    const judged = sections.length > 0 ? blankHiddenEntries(sections, data) : data;
    const hide = (key: string) => {
      hidden.add(key);
      if (Object.hasOwn(data, key)) {
        delete data[key];
        changed = true;
      }
    };

    for (let index = 0; index < fields.length; index += 1) {
      const field = fields[index];
      const section = sectionAt.get(index);
      if (section) {
        const shown = evaluateFieldRule(field.condition, judged, fields);
        if (!shown) for (let inside = index; inside < section.endIndex; inside += 1) hide(fields[inside].key);
        index = section.endIndex - 1;
        continue;
      }
      if (isRepeatEnd(field)) continue;
      if (!evaluateFieldRule(field.condition, judged, fields)) hide(field.key);
    }

    if (!changed) break;
  }

  return { answers: data, hidden };
}
