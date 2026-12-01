import { parseDateInput } from "@/lib/time/parse-date-input";

// What a parent is told while the person types: the day key once the text reads as a date, "" when the box is emptied, and
// nothing (null) while the text is half typed.
export function dateInputTyping(text: string): string | null {
  const day = parseDateInput(text);
  if (day) return day;
  return text.trim() === "" ? "" : null;
}
