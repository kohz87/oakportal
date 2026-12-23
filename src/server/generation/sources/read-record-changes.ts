import type { StoredCompanyAnswer } from "@/lib/templates/company-answers/company-answer-types";
import { recordChangeText } from "@/lib/templates/record-fields/record-change-text";
import { recordFieldType } from "@/lib/templates/record-fields/record-field-type";

// The record values changed for one batch, as they print, and the date behind each date.
export type RecordChanges = { values: Record<string, string>; dates: Record<string, string> };

// The record values among one company's answers. A key that may not be changed is left out, whatever was stored.
export function readRecordChanges(answers: Readonly<Record<string, StoredCompanyAnswer>>): RecordChanges {
  const changes: RecordChanges = { values: {}, dates: {} };
  for (const [key, answer] of Object.entries(answers)) {
    if (recordFieldType(key) === null || !("text" in answer) || answer.text.trim() === "") continue;
    const { text, iso } = recordChangeText(key, answer.text);
    changes.values[key] = text;
    if (iso) changes.dates[key] = iso;
  }
  return changes;
}
