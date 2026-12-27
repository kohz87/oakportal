import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import type { BatchStop } from "./batch-stop";
import { documentProblems } from "./document-problems";
import { isStuckTemplate } from "./is-stuck-template";
import { lacksAgreement } from "./lacks-agreement";
import { lostText } from "./lost-text";
import { missingAgreementText } from "./missing-agreement-text";
import type { OpenedCompany } from "./setup-types";
import type { WizardState } from "./wizard-types";

// All that keeps the batch from being made, over the companies whose documents were read, each with the place where it is settled and said once for a company. With several companies a line
// about one of them names it. It is worked out from what the page holds, so a line is gone as soon as its cause is. The server checks everything again.
export function setupBlockers(state: Pick<WizardState, "companyIds" | "templateIds" | "versions" | "own" | "masterValues">, companies: Readonly<Record<string, OpenedCompany>>, names: { company: (id: string) => string; template: (id: string) => string }): BatchStop[] {
  return state.companyIds.flatMap((companyId) => {
    const company = companies[companyId];
    if (!company) return [];
    const about = (line: string) => (state.companyIds.length > 1 && !line.includes(names.company(companyId)) ? names.company(companyId) + ": " + line : line);
    const short = (line: string) => (state.companyIds.length > 1 ? names.company(companyId) + ": " + line : line.charAt(0).toUpperCase() + line.slice(1));
    const stops = state.templateIds.flatMap((templateId): BatchStop[] => {
      const at = { companyId, templateId };
      const one = company.documents.find((known) => known.templateId === templateId);
      const specs = one?.specs ?? company.specs;
      // A value that is no question of the batch, such as the UEN, is called what its box is called.
      const labels = new Map([...Object.entries(one?.live.state.fields ?? {}).map(([key, { label }]) => [key, label] as const), ...specs.map((spec) => [spec.key, spec.label] as const)]);
      const shared = new Set(splitCompanyQuestions(specs).shared.map((spec) => spec.key));
      if (!one && company.problems.length > 0 && lacksAgreement(company, templateId)) return [{ text: names.company(companyId) + " has no service agreement yet.", short: short("no agreement yet"), here: "This document cannot be made yet.", said: missingAgreementText([shortCompanyName(names.company(companyId))], [names.template(templateId)]), to: at }];
      const isStuck = isStuckTemplate(state, company, templateId);
      return [
        // Why, and the button that settles it, stand above the document.
        ...(isStuck ? [{ text: about(names.template(templateId) + " changed in Setup: choose its new text above the document."), short: short(names.template(templateId) + " changed in Setup"), here: "This template changed in Setup.", said: "no document can be made from the text from before", to: at }] : []),
        ...(one?.lost ? [{ text: lostText(names.template(templateId), names.company(companyId)), short: short("look at your wording"), here: "Look at your wording.", said: "You see your own version. Copy what you need", to: at }] : []),
        ...Object.entries(documentProblems(state, company, at)).map(([key, message]) => {
          const line = labels.has(key) ? labels.get(key) + ": " + message : message;
          const label = labels.get(key) ?? company.lists.find(({ section }) => section === key.split("\n")[0])?.label;
          return { text: shared.has(key) ? line : about(line), ...(label ? { short: shared.has(key) ? label : short(label), here: "Still to settle here: " + label, said: message } : {}), to: { ...at, key } };
        }),
        ...company.problems.flatMap(({ key, message, gone, text, templateId: of }) => (key || gone || (isStuck && text) || (of ?? templateId) !== templateId ? [] : [{ text: about(message), short: short(names.template(templateId) + " cannot be made"), here: "This document cannot be made yet.", said: message, to: at }])),
      ];
    });
    return stops.filter(({ text }, i) => stops.findIndex((other) => other.text === text) === i);
  });
}
