import { readDateInput } from "./date-input-read";
import { isStoredTodayWord } from "./is-stored-today-word";

// What the date box posts: "" when empty, "YYYY-MM-DD" when the text is a date, otherwise the text as typed (so the server
// refuses it instead of saving a blank). A word "today" the box was given (stored) and nobody changed is posted as it was.
export function dateInputWire(text: string, stored?: string): string {
  if (isStoredTodayWord(text, stored)) return text;
  const trimmed = text.trim();
  return trimmed === "" ? "" : (readDateInput(trimmed) ?? trimmed);
}
