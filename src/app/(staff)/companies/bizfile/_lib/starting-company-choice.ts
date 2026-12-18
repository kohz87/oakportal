import { NEW_COMPANY_CHOICE } from "./new-company-choice";

// The company field's first value: "new" when the page was opened to add a company and the person may create one,
// otherwise the company in the top bar (or nothing).
export function startingCompanyChoice(input: { scopedCompanyId: string | null; startWithNew: boolean; canCreateCompany: boolean }): string {
  if (input.canCreateCompany && input.startWithNew) return NEW_COMPANY_CHOICE;
  return input.scopedCompanyId ?? "";
}
