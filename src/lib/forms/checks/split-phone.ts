// Splits a stored phone value into its country code and number. The longest listed code at the start wins; a "+digits" code
// followed by a space is taken as it is (the select shows it); anything else gets the default code with the whole text as the number.
import { PHONE_COUNTRY_CODE_VALUES } from "@/lib/forms/validation/phone-country-codes";

export function splitPhone(value: unknown, defaultCode: string): { code: string; number: string } {
  if (typeof value !== "string") return { code: defaultCode, number: "" };
  const text = value.trim();
  const listed = PHONE_COUNTRY_CODE_VALUES.filter((code) => text.startsWith(code)).sort((a, b) => b.length - a.length)[0];
  if (listed !== undefined) return { code: listed, number: text.slice(listed.length).trim() };
  const unlisted = /^(\+\d{1,4})\s+(.*)$/.exec(text);
  if (unlisted) return { code: unlisted[1]!, number: unlisted[2]!.trim() };
  return { code: defaultCode, number: text };
}
