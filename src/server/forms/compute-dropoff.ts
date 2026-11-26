import type { AnswerField, AnswerValue } from "./answer-types";
import { isAnswerable } from "./answerable-types";
import { isAnswered } from "./is-answered";
import { isFieldVisible } from "./is-field-visible";

export interface DropoffRow {
  fieldKey: string;
  label: string;
  stopped: number;
}

// For each saved draft, the first visible question still unanswered is where that person stopped.
// A draft with every question answered stopped nowhere (it only needs submitting).
export function computeDropoff(fields: readonly AnswerField[], drafts: readonly Record<string, unknown>[]): DropoffRow[] {
  const counts = new Map<string, number>();
  for (const answers of drafts) {
    const values = answers as Record<string, AnswerValue>;
    const stop = fields.find((field) => isAnswerable(field.type) && isFieldVisible(field.condition, values) && !isAnswered(answers[field.key]));
    if (stop) counts.set(stop.key, (counts.get(stop.key) ?? 0) + 1);
  }
  return fields
    .filter((field) => isAnswerable(field.type))
    .map((field) => ({ fieldKey: field.key, label: field.label ?? field.key, stopped: counts.get(field.key) ?? 0 }));
}
