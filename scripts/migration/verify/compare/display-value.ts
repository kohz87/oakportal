import { isSecretField } from "../expected/is-secret-field";
import { maskShownText } from "./mask-shown-text";
import { stableJson } from "./stable-json";
import { tagOf } from "./tag-of";

// The text a report shows for a value. By default nothing personal is ever printed (S6): a secret field shows only that a
// value is present; numbers and true/false are shown; text and dates show only their length and a tag, so two values can
// be seen to differ; JSON shows only "differs" plus a tag.
// With showMasked (the opt-in --show-masked flag) text, dates and JSON are shown with emails and ID-number shapes masked
// and cut to 120 characters. Secret, hash and ciphertext fields stay "[masked]" either way.
export function displayValue(field: string, value: unknown, showMasked = false): string | null {
  if (value === null || value === undefined) return null;
  if (isSecretField(field)) return "[masked]";
  if (typeof value === "number" || typeof value === "bigint" || typeof value === "boolean") return String(value);
  const isJson = typeof value === "object" && !(value instanceof Date);
  if (showMasked) return maskShownText(isJson ? stableJson(value) : value instanceof Date ? value.toISOString() : String(value));
  if (isJson) return "[json differs, tag " + tagOf(stableJson(value)) + "]";
  const text = value instanceof Date ? value.toISOString() : String(value);
  return "[" + (value instanceof Date ? "date" : "text") + ", " + text.length + " chars, tag " + tagOf(text) + "]";
}
