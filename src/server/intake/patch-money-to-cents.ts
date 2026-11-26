import { parseMoneyToCents } from "@/server/vault/financial/parse-money-to-cents";
import { optionalTextValue } from "./optional-text-value";

// Money typed as "1,234.50" in an agent's patch, as integer cents in text; text that is not an amount is shown as typed.
export function patchMoneyToCents(value: unknown): string | null | undefined {
  const typed = optionalTextValue(value);
  if (typed === undefined || typed === null) return typed;
  const parsed = parseMoneyToCents(typed);
  return parsed === null ? typed : parsed.toString();
}
