import type { FormFieldType } from "@/generated/prisma/client";
import { answerChoicesFor } from "@/server/forms/answer-choices-for";
import { resolveRepeatChoiceLabel } from "@/server/forms/repeat/resolve-repeat-choice-label";
import { responseAnswerText } from "@/server/forms/response-answer-text";

// What one stored answer shows on screen (the same words as the response PDF, with the form's own choice wording): see responseAnswerText.
// Pass every question of the form so a repeating entry's values are read against the question with the same key. Pass the answers so a
// dropdown whose choices come from a repeating section shows the person's name, not the id it stored.
export function answerDisplay(
  value: unknown,
  field?: { type: FormFieldType; options?: unknown; validation?: unknown },
  fields: readonly { key: string; options?: unknown }[] = [],
  answers?: Record<string, unknown>,
): string {
  const named = field?.type === "DROPDOWN" && answers ? resolveRepeatChoiceLabel(field.validation, value, answers) : null;
  return named ?? responseAnswerText(value, field?.type, field ? answerChoicesFor(field, fields) : undefined);
}
