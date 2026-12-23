import { dropEmptyLooks } from "@/lib/templates/block-look/drop-empty-looks";
import { changeLetterMarks } from "./change-letter-marks";

// Stored JSON whose text styles name only what they set. Each editor writes null for the rest, and not the same names, which would read as a change
// of the text. The same goes for paragraphs, tables and cells without spacing or lines of their own.
export function tidyLetter<T>(json: T): T {
  return changeLetterMarks(dropEmptyLooks(json), (attrs) => Object.fromEntries(Object.entries(attrs).filter(([, value]) => value != null)));
}
