import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import type { ConfigureDetails } from "@/server/generation/sources/load-configure-details";
import type { CompanyAsks } from "./batch-asks";
import { personBlanks } from "./person-blanks";
import type { WizardCompany } from "./wizard-types";

export type MissingDetails = { company: string; labels: string[] };

// By company, the names of what its record and the people picked for it lack: these will be marked blanks. A company that lacks nothing is
// left out, and so is a detail that no document of it prints, or a value given for this batch (changes).
export function missingDetails(details: ConfigureDetails, companies: readonly WizardCompany[], asksOf: (companyId: string) => CompanyAsks, changes: CompanyAnswers = {}): MissingDetails[] {
  return companies.flatMap(({ id, name }) => {
    const own = details[id];
    if (!own) return [];
    const labels = [...own.missing.filter((key) => !changes[id]?.[key]).map(ruleFieldLabel), ...personBlanks(own.people, asksOf(id))];
    return labels.length > 0 ? [{ company: name, labels }] : [];
  });
}
