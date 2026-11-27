import { parseMoneyToCents } from "@/server/vault/financial/parse-money-to-cents";

// An amount as comparable text: whole cents when it parses ("1,234.5" and "1234.50" are the same), else the raw text.
export function normalMoneyText(text: string | null): string | null {
  if (text === null) return null;
  const cents = parseMoneyToCents(text);
  return cents === null ? text : cents.toString();
}
