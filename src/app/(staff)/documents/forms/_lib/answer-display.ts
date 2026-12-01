import type { FormFieldType } from "@/generated/prisma/client";
import { answerChoicesFor } from "@/server/forms/answer-choices-for";
import { responseAnswerText } from "@/server/forms/response-answer-text";

// What one stored answer shows on screen (the same words as the response PDF, with the form's own choice wording): see responseAnswerText.
// Pass every question of the form so a repeating entry's values are read against the question with the same key.
export function answerDisplay(value: unknown, field?: { type: FormFieldType; options?: unknown }, fields: readonly { key: string; options?: unknown }[] = []): string {
  return responseAnswerText(value, field?.type, field ? answerChoicesFor(field, fields) : undefined);
}
