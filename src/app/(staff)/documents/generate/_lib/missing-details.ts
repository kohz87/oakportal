import type { CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import type { ConfigureDetails } from "@/server/generation/sources/load-configure-details";
import type { CompanyAsks } from "./batch-asks";
import type { WizardCompany } from "./wizard-types";

export type MissingDetails = { company: string; labels: string[] };

// By company, the names of what its record and the people picked for it lack: these will be marked blanks. A company that lacks nothing is
// left out, and so is a detail that no document of it prints.
export function missingDetails(details: ConfigureDetails, companies: readonly WizardCompany[], asksOf: (companyId: string) => CompanyAsks): MissingDetails[] {
  return companies.flatMap(({ id, name }) => {
    const own = details[id];
    if (!own) return [];
    const { questions, printed } = asksOf(id);
    const ofPeople = questions.flatMap((question: CompanyQuestion) => (question.type === "person" ? question.details : [])).filter(({ key }) => printed.has(key) && own.people[key]?.trim() === "");
    const labels = [...own.missing.map(ruleFieldLabel), ...ofPeople.map(({ label }) => label)];
    return labels.length > 0 ? [{ company: name, labels }] : [];
  });
}
