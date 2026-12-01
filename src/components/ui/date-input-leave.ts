import { parseDateInput } from "@/lib/time/parse-date-input";
import { dateInputText } from "./date-input-text";

// What happens when the person leaves the box. A date is written in the app format ("1 Dec 2026"). Text that is not a date is
// kept as typed and passed up as typed (never turned into a blank), so a stored date is not silently cleared and the server
// refuses it.
export function dateInputLeave(text: string): { text: string; notify: string | null } {
  const day = parseDateInput(text);
  if (day) return { text: dateInputText(day), notify: null };
  return { text, notify: text.trim() === "" ? null : text.trim() };
}
