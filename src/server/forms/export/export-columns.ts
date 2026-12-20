import type { FormField } from "@/generated/prisma/client";
import { answerColumnsFor } from "@/server/forms/responses/answer-columns";

// The question columns of an export, in form order: answerable questions only, labels unique ("(2)", "(3)"), the key when a question has no label.
export function exportColumns(fields: readonly FormField[]): { key: string; label: string }[] {
  return answerColumnsFor(fields, { summaryFieldKeys: [], columnOrder: [] }).map(({ key, label }) => ({ key, label }));
}
