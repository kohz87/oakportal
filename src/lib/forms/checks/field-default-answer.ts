// The answer a question starts with, from its default settings, or null for none. Dates use today or a real day; numbers keep
// the default as typed; a hidden question keeps its default as text; a dropdown's default must be one of its choices. A text default over the length cap is not used.
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import { readInputType } from "@/lib/forms/input-type";
import { isRealDayKey } from "@/lib/time/is-real-day-key";
import { readNumberText } from "./read-number-text";

// The longest default text a text question keeps (the same length as a typed answer is clipped to on the server).
const DEFAULT_TEXT_LIMIT = 5000;

export function fieldDefaultAnswer(
  field: { type: string; inputType: string | null | undefined; rules: FieldValidation | undefined; choices: readonly string[] },
  today: string,
): string | null {
  const rules = field.rules ?? readFieldValidation({});
  const text = typeof rules.defaultValue === "string" ? rules.defaultValue.trim() : "";
  if (field.type === "DROPDOWN") return text !== "" && field.choices.includes(text) ? text : null;
  if (field.type !== "SHORT_TEXT" && field.type !== "LONG_TEXT" && field.type !== "HIDDEN") return null;
  const inputType = readInputType(field.inputType);
  if (inputType === "date") {
    if (rules.alwaysDefaultToday) return today;
    if (isRealDayKey(text)) return text;
    return rules.defaultToday ? today : null;
  }
  if (inputType === "number") return readNumberText(text) !== null ? text : null;
  if (text === "" || text.length > DEFAULT_TEXT_LIMIT) return null;
  return text;
}
