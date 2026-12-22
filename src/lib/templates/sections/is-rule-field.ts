import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { PLACEHOLDER_CATALOGUE } from "@/lib/templates/placeholder-catalogue";

// True when a rule may test this key: a field that is filled from the records, or one a person is asked for. A key the system would fill
// but does not know (company.nothing) never has a value, and a repeat's own item (officer.name) has none outside the repeat.
export function isRuleField(key: string, aliases: ReadonlySet<string>): boolean {
  if (aliases.has(key.split(".")[0] ?? key)) return false;
  return !isCompanyDerivedKey(key) || PLACEHOLDER_CATALOGUE.some((entry) => entry.key === key);
}
