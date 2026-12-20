import type { FormFieldType } from "@/generated/prisma/enums";
import type { AnswerChoices } from "./answer-choices";
import { answerPlainText } from "./answer-plain-text";
import { signatureAnswerText } from "./signature-answer-text";
import { answerRowText } from "./answer-row-text";
import { timeZoneAnswerText } from "@/lib/forms/checks/time-zone-answer-text";
import { entryChoiceText } from "./entry-choice-text";
import { nestedRowsText } from "./nested-rows-text";
import { entryListText } from "./entry-list-text";
import { formatChoiceAnswer } from "./choices/format-choice-answer";
import { hasChoiceObject } from "./choices/has-choice-object";
import { isChoiceType } from "./choices/is-choice-type";

// One stored answer as plain text, for the response page and its PDF: a day as "12 May 2005", a stored code on a choice as words,
// uploaded files as a count, a list of choices joined, a list of rows (shareholders, officers) or one answer per entry of a repeating
// section as one numbered line each, a time as "2:30 pm, Singapore" and an
// ID number as its stored mask. Choices come from the form definition, so a choice shows the form's own wording. What a person typed into a text box is shown exactly as typed.
export function responseAnswerText(value: unknown, type?: FormFieldType, choices: AnswerChoices = { choices: [], byKey: {} }): string {
  // A drawn signature is never shown as text (base64 has no place on a page, in a PDF line or in a search), alone or in a list (a repeating section).
  if (type === "SIGNATURE" && typeof value === "string") {
    const signature = signatureAnswerText(value);
    if (signature !== null) return signature;
  }
  // A choice question of a repeating section is one slot per entry: one numbered line each, before the single-answer wording below.
  if (Array.isArray(value)) {
    const perEntryChoice = entryChoiceText(value, type, choices);
    if (perEntryChoice !== null) return perEntryChoice;
  }
  // A choice with Other text or nested picks is an object (or a list holding one): shown as "Label (detail; child)".
  if (isChoiceType(type) && hasChoiceObject(value)) return formatChoiceAnswer(value, choices.choices.map((choice) => (typeof choice === "string" ? { value: choice, label: choice } : choice)));
  if (typeof value === "string") return answerPlainText(value, type, choices.choices);
  if (Array.isArray(value)) {
    if (value.length === 0) return "";
    if (type === "FILE_UPLOAD") return value.length + (value.length === 1 ? " file" : " files");
    const nested = nestedRowsText(value, choices);
    if (nested !== null) return nested;
    const perEntry = entryListText(value, type, choices);
    if (perEntry !== null) return perEntry;
    const rows = value.filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === "object" && !Array.isArray(entry));
    if (rows.length > 0) {
      const lines = rows.map((row) => answerRowText(row, choices.byKey)).filter((line) => line !== "");
      return lines.map((line, index) => (lines.length > 1 ? index + 1 + ". " + line : line)).join("\n");
    }
    return value
      .filter((entry): entry is string => typeof entry === "string")
      .map((entry) => (type === "SIGNATURE" ? signatureAnswerText(entry) : null) ?? answerPlainText(entry, type, choices.choices))
      .join(", ");
  }
  if (value && typeof value === "object" && typeof (value as { masked?: unknown }).masked === "string") return (value as { masked: string }).masked;
  // A time with its zone, as the old product stored it: { time, timezone }.
  if (value && typeof value === "object" && "time" in value) return timeZoneAnswerText(value);
  return "";
}
