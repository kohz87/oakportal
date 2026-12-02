import { parseDateInput } from "@/lib/time/parse-date-input";
import { REAL_DATE_MESSAGE } from "@/lib/validation/date-message";
import { dateInputText } from "./date-input-text";

// What is wrong with the text in a date box, or null when it is fine. Blank is fine here (the "required" rule says so).
// min and max are day keys.
export function dateInputMessage(text: string, min?: string, max?: string): string | null {
  if (text.trim() === "") return null;
  const day = parseDateInput(text);
  if (!day) return REAL_DATE_MESSAGE;
  if (min && day < min) return "Choose " + dateInputText(min) + " or later.";
  if (max && day > max) return "Choose " + dateInputText(max) + " or earlier.";
  return null;
}
