import type { AnswerChoices } from "./answer-choices";
import { answerRowText } from "./answer-row-text";
import { isObjectRecord } from "./repeat/is-object-record";

// A list of lists of rows (the shareholders or officers of each entry of a repeating section): one numbered line per entry, its rows
// worded as in answerRowText and joined with "; ". Null when no inner list holds a row, so other lists read as they did.
export function nestedRowsText(value: readonly unknown[], choices: AnswerChoices): string | null {
  if (!value.some((slot) => Array.isArray(slot) && slot.some(isObjectRecord))) return null;
  const lines = value.map((slot) => (Array.isArray(slot) ? slot.filter(isObjectRecord).map((row) => answerRowText(row, choices.byKey)).filter((line) => line !== "").join("; ") : ""));
  const shown = lines.map((line, index) => ({ line, number: index + 1 })).filter((entry) => entry.line !== "");
  return shown.map((entry) => (lines.length > 1 ? entry.number + ". " + entry.line : entry.line)).join("\n");
}
