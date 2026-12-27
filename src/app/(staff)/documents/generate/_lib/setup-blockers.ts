import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { documentProblems } from "./document-problems";
import type { OpenedCompany } from "./setup-types";
import type { WizardState } from "./wizard-types";

// All that keeps the batch from being made, in words and each once, over the companies whose documents were read. With several companies a line about one of
// them names it. The server checks everything again.
export function setupBlockers(state: WizardState, companies: Readonly<Record<string, OpenedCompany>>, nameOf: (companyId: string) => string): string[] {
  const lines = state.companyIds.flatMap((companyId) => {
    const company = companies[companyId];
    if (!company) return [];
    const about = (line: string) => (state.companyIds.length > 1 && !line.includes(nameOf(companyId)) ? nameOf(companyId) + ": " + line : line);
    const typed = state.templateIds.flatMap((templateId) => {
      const specs = company.documents.find((one) => one.templateId === templateId)?.specs ?? company.specs;
      const labels = new Map(specs.map((spec) => [spec.key, spec.label]));
      const shared = new Set(splitCompanyQuestions(specs).shared.map((spec) => spec.key));
      return Object.entries(documentProblems(state, company, { companyId, templateId })).map(([key, message]) => (shared.has(key) ? labels.get(key) + ": " + message : about(labels.has(key) ? labels.get(key) + ": " + message : message)));
    });
    return [...typed, ...company.problems.flatMap(({ key, message, gone }) => (key || gone ? [] : [about(message)]))];
  });
  return [...new Set(lines)];
}
