import { parseMoneyToCents } from "./parse-money-to-cents";

// Optional money text to integer cents. Null when the text is absent or is not an amount.
export function optionalMoneyCents(text: string | null | undefined): bigint | null {
  return text === null || text === undefined ? null : parseMoneyToCents(text);
}
