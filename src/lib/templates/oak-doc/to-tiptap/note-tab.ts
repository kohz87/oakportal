import { addNote } from "./add-note";
import type { Converter } from "./convert-types";

// Says that a tab of the Word file prints as a space.
export function noteTab(cx: Converter): void {
  addNote(cx, "changed", "tab", "A tab here prints as one space, so what follows it does not line up as in Word.");
}
