import type { FormFieldType } from "@/generated/prisma/enums";
import { isAnswerable } from "./answerable-types";
import type { AnswerValue } from "./answer-types";
import { hasAnswer } from "./has-answer";
import { viewHiddenKeys } from "./rules/view-hidden-keys";

// Share of the answerable questions that have an answer, as a whole percentage (0 to 100). Hidden questions do not count.
export function draftProgress(
  fields: readonly { key: string; type: FormFieldType; inputType?: string | null; condition?: unknown }[],
  answers: Record<string, unknown>,
): number {
  const hidden = viewHiddenKeys(fields, answers);
  const answerable = fields.filter((field) => isAnswerable(field.type) && !hidden.has(field.key));
  if (answerable.length === 0) return 0;
  const answered = answerable.filter((field) => hasAnswer(answers[field.key] as AnswerValue | undefined)).length;
  return Math.round((answered / answerable.length) * 100);
}