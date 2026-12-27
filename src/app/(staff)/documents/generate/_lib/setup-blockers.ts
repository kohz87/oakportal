import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import type { BatchStop } from "./batch-stop";
import { documentProblems } from "./document-problems";
import { lacksAgreement } from "./lacks-agreement";
import { lostText } from "./lost-text";
import type { OpenedCompany } from "./setup-types";
import type { WizardState } from "./wizard-types";

// All that keeps the batch from being made, over the companies whose documents were read, each with the place where it is settled and said once for a company. With several companies a line
// about one of them names it. It is worked out from what the page holds, so a line is gone as soon as its cause is. The server checks everything again.
export function setupBlockers(state: Pick<WizardState, "companyIds" | "templateIds" | "own" | "masterValues">, companies: Readonly<Record<string, OpenedCompany>>, names: { company: (id: string) => string; template: (id: string) => string }): BatchStop[] {
  return state.companyIds.flatMap((companyId) => {
    const company = companies[companyId];
    if (!company) return [];
    const about = (line: string) => (state.companyIds.length > 1 && !line.includes(names.company(companyId)) ? names.company(companyId) + ": " + line : line);
    const short = (line: string) => (state.companyIds.length > 1 ? names.company(companyId) + ": " + line : line.charAt(0).toUpperCase() + line.slice(1));
    const stops = state.templateIds.flatMap((templateId): BatchStop[] => {
      const at = { companyId, templateId };
      const one = company.documents.find((known) => known.templateId === templateId);
      const specs = one?.specs ?? company.specs;
      const labels = new Map(specs.map((spec) => [spec.key, spec.label]));
      const shared = new Set(splitCompanyQuestions(specs).shared.map((spec) => spec.key));
      if (!one && company.problems.length > 0 && lacksAgreement(company, templateId)) return [{ text: names.company(companyId) + " has no service agreement yet.", short: short("no agreement yet"), to: at }];
      return [
        ...(one?.lost ? [{ text: lostText(names.template(templateId), names.company(companyId)), short: short("look at your wording"), to: at }] : []),
        ...Object.entries(documentProblems(state, company, at)).map(([key, message]) => {
          const line = labels.has(key) ? labels.get(key) + ": " + message : message;
          const label = labels.get(key) ?? company.lists.find(({ section }) => section === key.split("\n")[0])?.label;
          return { text: shared.has(key) ? line : about(line), ...(label ? { short: shared.has(key) ? label : short(label) } : {}), to: { ...at, key } };
        }),
        ...company.problems.flatMap(({ key, message, gone, templateId: of }) => (key || gone || (of ?? templateId) !== templateId ? [] : [{ text: about(message), short: short(names.template(templateId) + " cannot be made"), to: at }])),
      ];
    });
    return stops.filter(({ text }, i) => stops.findIndex((other) => other.text === text) === i);
  });
}
