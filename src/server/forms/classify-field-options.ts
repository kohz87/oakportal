// Says what state a question's stored options are in, as one reason code. Pure: no database, so the live count and the builder
// use the same rules. "none" and "ok" are the only codes that need no action from staff.
import { readStoredChoices } from "@/server/forms/read-stored-choices";

export type FieldOptionsClass =
  | "none"
  | "ok"
  | "no_choices"
  | "unreadable"
  | "partly_unreadable"
  | "duplicate_value"
  | "extra_behaviour_not_shown"
  | "faq_item_without_body"
  | "options_not_used";

const CHOICE_TYPES: readonly string[] = ["SINGLE_CHOICE", "MULTIPLE_CHOICE", "DROPDOWN"];

export function classifyFieldOptions(field: { type: string; inputType?: string | null; options: unknown }): FieldOptionsClass {
  const { options } = field;
  let list: unknown[] | null;
  if (Array.isArray(options)) list = options;
  else if (options !== null && typeof options === "object") {
    const choices = (options as { choices?: unknown }).choices;
    list = choices === undefined ? [] : Array.isArray(choices) ? choices : null;
  } else list = options === null || options === undefined ? [] : null;

  const isFaq = field.type === "PARAGRAPH" && field.inputType === "info_faq";
  if (!CHOICE_TYPES.includes(field.type) && !isFaq) return list !== null && list.length > 0 ? "options_not_used" : "none";
  if (list === null) return "unreadable";
  if (list.length === 0) return "no_choices";

  const entries = readStoredChoices(options);
  if (entries.length === 0) return "unreadable";
  if (entries.length < list.length) return "partly_unreadable";
  if (isFaq) return entries.some((entry) => entry.bodyHtml === null) ? "faq_item_without_body" : "ok";
  if (new Set(entries.map((entry) => entry.value)).size < entries.length) return "duplicate_value";
  const hasExtra = list.some((item) => {
    if (item === null || typeof item !== "object" || Array.isArray(item)) return false;
    const entry = item as Record<string, unknown>;
    return (
      entry.allowTextInput === true ||
      (Array.isArray(entry.childOptions) && entry.childOptions.length > 0) ||
      (entry.condition !== null && typeof entry.condition === "object") ||
      (typeof entry.tooltipText === "string" && entry.tooltipText.trim() !== "")
    );
  });
  return hasExtra ? "extra_behaviour_not_shown" : "ok";
}
