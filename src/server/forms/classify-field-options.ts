// Says what state a question's stored options are in, as one reason code. Pure: no database, so the live count and the builder
// use the same rules. "none" and "ok" are the only codes that need no action from staff.
import { readInputType } from "@/lib/forms/input-type";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";

export type FieldOptionsClass =
  | "none"
  | "ok"
  | "no_choices"
  | "unreadable"
  | "partly_unreadable"
  | "duplicate_value"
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

  const isFaq = field.type === "PARAGRAPH" && readInputType(field.inputType) === "info_faq";
  if (!CHOICE_TYPES.includes(field.type) && !isFaq) return list !== null && list.length > 0 ? "options_not_used" : "none";
  if (list === null) return "unreadable";
  if (list.length === 0) return "no_choices";

  const entries = readFieldOptions(options);
  if (entries.length === 0) return "unreadable";
  if (entries.length < list.length) return "partly_unreadable";
  if (isFaq) return entries.some((entry) => entry.bodyHtml === null) ? "faq_item_without_body" : "ok";
  if (new Set(entries.map((entry) => entry.value)).size < entries.length) return "duplicate_value";
  return "ok";
}
