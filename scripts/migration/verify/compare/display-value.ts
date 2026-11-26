import { isSecretField } from "../expected/is-secret-field";
import { stableJson } from "./stable-json";

const MAX_SHOWN = 200;

// The text a report shows for a value. A secret field shows only that a value is present; long text is cut.
export function displayValue(field: string, value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (isSecretField(field)) return "[masked]";
  let text: string;
  if (value instanceof Date) text = value.toISOString();
  else if (typeof value === "object" && (Array.isArray(value) || (value as object).constructor === Object)) text = stableJson(value);
  else text = String(value);
  return text.length > MAX_SHOWN ? text.slice(0, MAX_SHOWN) + "..." : text;
}
