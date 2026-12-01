import type { FormFieldType } from "@/generated/prisma/client";
import { responseAnswerText } from "@/server/forms/response-answer-text";

// What one stored answer shows on screen (the same words as the response PDF): see responseAnswerText.
export function answerDisplay(value: unknown, field?: { type: FormFieldType }): string {
  return responseAnswerText(value, field?.type);
}
