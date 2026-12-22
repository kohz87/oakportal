import { mapAcraEntityType } from "./map-acra-entity-type";

export interface FyeDayMonth {
  day: number;
  month: number;
}

// Company types ACRA gives an accounts due date for that follow the 6 and 7 month rule. Guarantee companies, partnerships and the rest get no calculated FYE.
const WITH_FYE = new Set(["PRIVATE_LIMITED", "EXEMPTED_PRIVATE_LIMITED", "PUBLIC_LIMITED", "FOREIGN_COMPANY", "VARIABLE_CAPITAL_COMPANY"]);

// The financial year end worked backwards from an accounts due date (YYYY-MM-DD): 6 months back for a public company limited by shares, 7 for
// the other company types, then the last day of that month. Months are counted on year and month only, so 30 Sep less 7 months is the end of
// February, never a "30 Feb" that rolls into March. Null for "na", a blank or any text that is not a real date, and for types without the rule.
// An extension of time makes the result wrong, so it is shown as calculated and never written to a company.
export function calculateFyeFromAccountsDue(accountsDue: string | null | undefined, entityType: string, companyTypeDescription = ""): FyeDayMonth | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((accountsDue ?? "").trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate()) return null;
  const type = mapAcraEntityType(entityType, companyTypeDescription);
  if (!WITH_FYE.has(type)) return null;
  const monthIndex = year * 12 + (month - 1) - (type === "PUBLIC_LIMITED" ? 6 : 7);
  const fyeYear = Math.floor(monthIndex / 12);
  const fyeMonth = (monthIndex % 12) + 1;
  return { day: new Date(Date.UTC(fyeYear, fyeMonth, 0)).getUTCDate(), month: fyeMonth };
}
