import { parseDateInput } from "@/lib/time/parse-date-input";

// What the date box posts: "" when empty, "YYYY-MM-DD" when the text is a date, otherwise the text as typed (so the server
// refuses it instead of saving a blank).
export function dateInputWire(text: string): string {
  const trimmed = text.trim();
  return trimmed === "" ? "" : (parseDateInput(trimmed) ?? trimmed);
}
