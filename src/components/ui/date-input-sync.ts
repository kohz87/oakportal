import { readDateInput } from "./date-input-read";
import { dateInputText } from "./date-input-text";

// A controlled date box was given a new value: the text to show, or null when the box already shows it (so typing is not
// overwritten).
export function dateInputSync(value: string, currentText: string): string | null {
  return value === (readDateInput(currentText) ?? currentText.trim()) || (value === "" && currentText.trim() === "") ? null : dateInputText(value);
}
