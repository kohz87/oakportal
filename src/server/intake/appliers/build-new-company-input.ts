import { ValidationError } from "@/lib/errors";
import type { FieldForApply } from "./intake-applier";
import { NEW_COMPANY_FIELDS, NEW_COMPANY_PREFIX } from "./onboarding-field-keys";
import { readAcceptedValue } from "./read-accepted-value";

// The input createCompany takes, built only from accepted newCompany. fields. The proposal's changes are never read, and no
// party key (officer, shareholder, charge) is in the allowlist, so a party forged into a proposal cannot reach the service.
// The reason is for the approver only and is not sent on.
export function buildNewCompanyInput(fields: readonly FieldForApply[]): Record<string, unknown> {
  const name = readAcceptedValue(fields, NEW_COMPANY_PREFIX + "name");
  const uen = readAcceptedValue(fields, NEW_COMPANY_PREFIX + "uen");
  if (name === undefined || uen === undefined) {
    throw new ValidationError("Accept the company name and UEN to create the company.");
  }
  const input: Record<string, unknown> = {};
  for (const key of NEW_COMPANY_FIELDS) {
    if (key === "reason") continue;
    const value = readAcceptedValue(fields, NEW_COMPANY_PREFIX + key);
    if (value === undefined) continue;
    if (key === "financialYearEnd") {
      // createCompany takes the day and the month as two fields, as the company form does.
      const { day, month } = value as { day: number; month: number };
      input.financialYearEndDay = day;
      input.financialYearEndMonth = month;
    } else {
      input[key] = value;
    }
  }
  return input;
}
