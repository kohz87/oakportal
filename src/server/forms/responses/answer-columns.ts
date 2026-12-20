import type { FormFieldType } from "@/generated/prisma/enums";
import { isAnswerable } from "@/server/forms/answerable-types";
import { orderColumnKeys } from "./order-column-keys";

export interface AnswerColumn {
  key: string;
  label: string;
  onByDefault: boolean;
}

// One column per answerable question, in the order of the form's responseTable settings. Display blocks, info blocks and hidden questions
// are skipped. Labels are made unique with " (2)", " (3)". Summary keys that no longer name a question are dropped.
export function answerColumnsFor(
  fields: readonly { key: string; type: FormFieldType; label: string | null }[],
  table: { summaryFieldKeys: readonly string[]; columnOrder: readonly string[] },
): AnswerColumn[] {
  const questions = fields.filter((field) => field.type !== "HIDDEN" && isAnswerable(field.type));
  const labelOf = new Map<string, string>();
  const taken = new Set<string>();
  for (const field of questions) {
    const base = (field.label ?? "").trim() || field.key;
    let label = base;
    for (let n = 2; taken.has(label); n++) label = base + " (" + n + ")";
    taken.add(label);
    labelOf.set(field.key, label);
  }
  const summary = new Set(table.summaryFieldKeys);
  const ordered = orderColumnKeys(
    questions.map((field) => field.key),
    table.columnOrder,
  );
  return ordered.map((key) => ({ key, label: labelOf.get(key) ?? key, onByDefault: summary.has(key) }));
}
