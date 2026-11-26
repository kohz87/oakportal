import { originOf } from "./origin-of";
import { settingText } from "./setting-text";

// The form of one setting that is compared: text trimmed (hosts lower-cased), TLS as on or off,
// a URL reduced to its origin.
export function comparable(key: string, value: unknown): string {
  if (key === "secure") return value === true || value === "true" ? "on" : "off";
  if (key === "baseUrl") return originOf(settingText(value));
  if (key === "host") return settingText(value).toLowerCase();
  return settingText(value);
}
