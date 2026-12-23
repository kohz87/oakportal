import { changeLetterMarks } from "./change-letter-marks";

// Stored JSON whose text styles name only what they set. Each editor writes null for the rest, and not the same names, which would read as a change
// of the text.
export function tidyLetter<T>(json: T): T {
  return changeLetterMarks(json, (attrs) => Object.fromEntries(Object.entries(attrs).filter(([, value]) => value != null)));
}
