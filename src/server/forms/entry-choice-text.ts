import type { FormFieldType } from "@/generated/prisma/enums";
import type { AnswerChoices } from "./answer-choices";
import { hasChoiceObject } from "./choices/has-choice-object";
import { formatChoiceAnswer } from "./choices/format-choice-answer";
import { isChoiceType } from "./choices/is-choice-type";

// A choice question kept one slot per entry of a repeating section, as plain text: one numbered line per entry that has an
// answer, each worded as a choice answer is elsewhere (Other text and nested picks included). Null when the list is not one slot
// per entry: a multiple-choice list of picks is one answer, and only a list of lists is one slot per entry.
export function entryChoiceText(value: readonly unknown[], type: FormFieldType | undefined, choices: AnswerChoices): string | null {
  if (!isChoiceType(type)) return null;
  // Only a slot holding Other text or nested picks needs the choice wording; plain picks read as in entryListText.
  if (!value.some(hasChoiceObject)) return null;
  if (type === "MULTIPLE_CHOICE" && !value.some((slot) => Array.isArray(slot))) return null;
  const options = choices.choices.map((choice) => (typeof choice === "string" ? { value: choice, label: choice } : choice));
  const lines = value.map((slot) => (slot === null || slot === undefined || slot === "" ? "" : formatChoiceAnswer(slot, options)));
  const shown = lines.map((line, index) => ({ line, number: index + 1 })).filter((entry) => entry.line.trim() !== "");
  return shown.map((entry) => (lines.length > 1 ? entry.number + ". " + entry.line : entry.line)).join("\n");
}
