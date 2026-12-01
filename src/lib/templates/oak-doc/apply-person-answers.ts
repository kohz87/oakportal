import { formatPersonAnswer } from "./format-person-answer";
import type { OakDocItem } from "./oak-doc-types";
import type { OakDocPersonAnswers, OakDocPersonField } from "./person-field-types";
import { personKeys } from "./person-keys";

// Adds each person's answers to their item as the "item.<key>" values the section prints. Every question the section asks is set, blank
// when it has no answer, so a condition on it is false rather than unknown. Sections without questions are returned as they were.
export function applyPersonAnswers(
  items: Readonly<Record<string, OakDocItem[]>>,
  fields: Readonly<Record<string, readonly OakDocPersonField[]>>,
  answers: Readonly<OakDocPersonAnswers>,
): Record<string, OakDocItem[]> {
  const out: Record<string, OakDocItem[]> = { ...items };
  for (const [section, list] of Object.entries(fields)) {
    const people = items[section];
    if (!people) continue;
    const keys = personKeys(people.map((item) => item.person ?? "")).map((key, index) => people[index]?.key ?? key);
    out[section] = people.map((item, index) => {
      const values = { ...item.values };
      const dates = { ...item.dates };
      for (const field of list) {
        const printed = formatPersonAnswer(answers[section]?.[keys[index] ?? ""]?.[field.key] ?? "", field.type);
        values["item." + field.key] = printed.text;
        if (printed.iso) dates["item." + field.key] = printed.iso;
      }
      return { ...item, values, dates };
    });
  }
  return out;
}
