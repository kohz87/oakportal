import type { FormFieldType } from "@/generated/prisma/enums";
import type { AnswerChoices } from "@/server/forms/answer-choices";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { nameRepeatChoice } from "@/server/forms/repeat/name-repeat-choice";
import { responseAnswerText } from "@/server/forms/response-answer-text";

// One answer as plain text for the review step. A file question shows the file names; an ID number shows only its stored
// mask; a choice shows the form's own wording. Returns "" when nothing was answered.
export function formatReviewValue(field: PublicFormField, value: unknown, fileNames: readonly string[], answers?: Record<string, unknown>): string {
  if (field.type === "FILE_UPLOAD") return fileNames.join(", ");
  if (value === undefined || value === null || value === "") return "";
  if (Array.isArray(value) && value.length === 0) return "";
  if (typeof value === "object" && !Array.isArray(value) && "masked" in value) return String((value as { masked: unknown }).masked);
  const choices: AnswerChoices = { choices: field.options.map((option) => ({ value: option.value, label: option.label })), byKey: {} };
  // A dropdown fed from a repeating section shows the person's name, not the id it stored.
  const named = field.type === "DROPDOWN" && answers ? nameRepeatChoice(field.validation, value, answers) : value;
  return responseAnswerText(named, field.type as FormFieldType, choices);
}
