import type { FormFieldType } from "@/generated/prisma/enums";
import type { AnswerChoices } from "./answer-choices";
import { answerPlainText } from "./answer-plain-text";
import { answerRowText } from "./answer-row-text";

// One stored answer as plain text, for the response page and its PDF: a day as "12 May 2005", a stored code on a choice as words,
// uploaded files as a count, a list of choices joined, a repeating group (shareholders, officers) as one line per entry, and an
// ID number as its stored mask. Choices come from the form definition, so a choice shows the form's own wording. What a person typed into a text box is shown exactly as typed.
export function responseAnswerText(value: unknown, type?: FormFieldType, choices: AnswerChoices = { choices: [], byKey: {} }): string {
  if (typeof value === "string") return answerPlainText(value, type, choices.choices);
  if (Array.isArray(value)) {
    if (value.length === 0) return "";
    if (type === "FILE_UPLOAD") return value.length + (value.length === 1 ? " file" : " files");
    const rows = value.filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === "object" && !Array.isArray(entry));
    if (rows.length > 0) {
      const lines = rows.map((row) => answerRowText(row, choices.byKey)).filter((line) => line !== "");
      return lines.map((line, index) => (lines.length > 1 ? index + 1 + ". " + line : line)).join("; ");
    }
    return value.filter((entry): entry is string => typeof entry === "string").map((entry) => answerPlainText(entry, type, choices.choices)).join(", ");
  }
  if (value && typeof value === "object" && typeof (value as { masked?: unknown }).masked === "string") return (value as { masked: string }).masked;
  return "";
}
