import { parseDateInput } from "@/lib/time/parse-date-input";
import { dateInputText } from "./date-input-text";
import { readDateInput } from "./date-input-read";

// What happens when the person leaves the box. A date (read by the full rule: "1/12/26" and "28sep25" too) is written in the app
// format ("1 Dec 2026"). The parent is told the day only when typing did not already tell it (the strict rule did not read it).
// Text that is not a date is kept as typed and passed up as typed (never turned into a blank), so a stored date is not silently
// cleared and the server refuses it.
export function dateInputLeave(text: string): { text: string; notify: string | null } {
  const day = readDateInput(text);
  if (day) return { text: dateInputText(day), notify: parseDateInput(text) ? null : day };
  return { text, notify: text.trim() === "" ? null : text.trim() };
}
